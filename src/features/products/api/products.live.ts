import { apiClient } from '@/shared/lib/axios'
import { getApiErrorStatus } from '@/shared/lib/apiError'
import { env } from '@/shared/lib/env'
import type {
  PartFilters,
  PartKind,
  PartMaterial,
  PartsPage,
  Product,
  ProductVariant,
} from '@/shop/shared/types'
import { parsePrice } from '@/features/products/lib/pricing'
import { PARTS_PAGE_SIZE } from '@/features/products/lib/paginate'

/**
 * Real catalog (FRONTEND_FULL_FLOW_AR.md §3):
 *   GET /categories           active categories
 *   GET /products?page&limit&categoryId&search   published products
 *   GET /products/{id}        one product (unpublished → 404)
 *   GET /media/{key}          public image
 *
 * Field names follow swagger.yaml (Product.title, ProductVariant.price, ProductImage.url).
 */

export interface ApiCategory {
  id: string
  name?: string
  slug?: string
}

interface ApiImage {
  id?: string
  key?: string
  url?: string
  sortOrder?: number
}

interface ApiVariant {
  id: string
  name?: string | null
  sku?: string | null
  material?: string | null
  color?: string | null
  price?: string | number | null
  unitPrice?: string | number | null
  stockQuantity?: number | null
  fulfillmentMode?: string | null
  isActive?: boolean | null
  /** Server-derived: variant active AND product active AND (MADE_TO_ORDER OR stock > 0). */
  isAvailable?: boolean | null
}

export interface ApiProduct {
  startingPrice?: string | number | null
  id: string
  /** Product name in the backend contract (swagger: Product.title). */
  title: string
  description?: string | null
  isActive?: boolean | null
  categoryId?: string | null
  category?: ApiCategory | null
  images?: ApiImage[] | null
  variants?: ApiVariant[] | null
}

interface ApiList<T> {
  data: T[]
  pagination?: { page: number; limit: number; total: number | string }
}

const LIST_TIMEOUT_MS = 12_000

/* ------------------------------------------------------------------ categories */

let cachedCategories: { data: ApiCategory[]; expiresAt: number } | undefined
let pendingCategories: Promise<ApiCategory[]> | undefined

export async function listCategories(): Promise<ApiCategory[]> {
  if (cachedCategories && cachedCategories.expiresAt > Date.now()) return cachedCategories.data
  pendingCategories ??= apiClient.get<ApiList<ApiCategory> | ApiCategory[]>('/categories')
    .then(({ data }) => {
      const categories = Array.isArray(data) ? data : (data.data ?? [])
      cachedCategories = { data: categories, expiresAt: Date.now() + 60_000 }
      return categories
    })
    .finally(() => { pendingCategories = undefined })
  return pendingCategories
}

/** Keywords that tie a backend category name to the library's four filter chips. */
const KIND_KEYWORDS: Record<PartKind, string[]> = {
  home: ['بيت', 'منزل', 'home', 'house'],
  workshop: ['ورش', 'workshop'],
  gifts: ['هدي', 'هداي', 'gift'],
  spare: ['بديل', 'spare', 'replacement'],
}

function kindOf(categoryName: string | undefined): PartKind | undefined {
  if (!categoryName) return undefined
  const name = categoryName.toLowerCase()
  return (Object.keys(KIND_KEYWORDS) as PartKind[]).find((kind) =>
    KIND_KEYWORDS[kind].some((word) => name.includes(word)),
  )
}

/* ------------------------------------------------------------------ mapping */

const MATERIALS: PartMaterial[] = ['PETG', 'PLA', 'ABS']

/** Public image URL. `key` may contain slashes: encode each segment, not the separators. */
export function mediaUrl(image: ApiImage | undefined): string | undefined {
  if (!image) return undefined
  // The server answers a root path such as `/media/{id}` (outside /api/v1).
  const path =
    image.url ??
    (image.key ? `/media/${image.key.split('/').map(encodeURIComponent).join('/')}` : undefined)
  if (!path) return undefined
  // Absolute VITE_API_URL: the image lives on the API's origin, not the website's.
  if (path.startsWith('/') && /^https?:/.test(env.apiUrl)) return new URL(path, env.apiUrl).href
  return path
}

/** Only variants the checkout accepts: active and IN_STOCK (MADE_TO_ORDER is for custom quotes). */
function orderableVariants(product: ApiProduct): ProductVariant[] {
  return (product.variants ?? [])
    .filter(
      (variant) =>
        variant.isActive !== false && (variant.fulfillmentMode ?? 'IN_STOCK') === 'IN_STOCK',
    )
    .flatMap((variant) => {
      const price = parsePrice(variant.price ?? variant.unitPrice)
      if (price === null) return []
      return [{
        id: variant.id,
        color: variant.color ?? undefined,
        material: variant.material ?? undefined,
        price,
        stock: variant.isAvailable === false ? 0 : (variant.stockQuantity ?? 0),
      }]
    })
}

export function mapProduct(product: ApiProduct, categories: ApiCategory[]): Product | null {
  if (product.isActive === false) return null
  const variants = orderableVariants(product)

  const category =
    product.category ?? categories.find((item) => item.id === product.categoryId) ?? undefined
  const startingPrice = parsePrice(product.startingPrice)
  const materialText = variants[0]?.material
  const material = MATERIALS.find((item) => item === materialText?.toUpperCase())
  const colors = [...new Set(variants.map((variant) => variant.color).filter(Boolean))] as string[]

  const specs: Product['specs'] = []
  if (materialText) specs.push({ label: 'الخامة', value: materialText })
  if (colors.length) specs.push({ label: 'الألوان', value: colors.join('، ') })

  return {
    id: product.id,
    name: product.title,
    brand: 'Print It',
    category: 'ready',
    // Legacy numeric field is kept for mock compatibility; live displays use startingPrice / variant price.
    price: startingPrice ?? variants[0]?.price ?? 0,
    startingPrice,
    rating: 0,
    reviews: 0,
    description: product.description ?? '',
    specs,
    partKind: kindOf(category?.name),
    categoryLabel: category?.name,
    material,
    subtitle: [materialText].filter(Boolean).join(' · ') || undefined,
    image: mediaUrl([...(product.images ?? [])].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))[0]),
    colors: colors.length ? colors : undefined,
    variants,
  }
}

/* ------------------------------------------------------------------ requests */

/** The backend category that stands for one of the library's filter chips (if any). */
function categoryIdForKind(kind: PartKind | undefined, categories: ApiCategory[]): string | undefined {
  if (!kind) return undefined
  return categories.find((category) => kindOf(category.name) === kind)?.id
}

export const liveProductsApi = {
  /**
   * One page per call (GET /products?page&limit): the library never downloads the whole catalog.
   * The category chip is sent as `categoryId`, so the server does the filtering and the count.
   */
  listPartsPage: async (filters: PartFilters): Promise<PartsPage> => {
    const page = Math.max(1, filters.page ?? 1)
    const limit = filters.limit ?? PARTS_PAGE_SIZE
    const search = filters.search?.trim() ?? ''
    // Category IDs come from the API; old kind links are retained for compatibility.
    const categories = await listCategories().catch(() => {
      if (filters.kinds?.length && !filters.categoryId) throw new Error('Categories unavailable')
      return []
    })
    const categoryId = filters.categoryId || categoryIdForKind(filters.kinds?.[0], categories)
    if (filters.kinds?.length && !categoryId) return { items: [], total: 0, page, pageSize: limit }

    const { data } = await apiClient.get<ApiList<ApiProduct>>('/products', {
      params: {
        page,
        limit,
        ...(search ? { search: search.slice(0, 120) } : {}),
        ...(categoryId ? { categoryId } : {}),
      },
      // Show the local fallback instead of a 30 s spinner when the server is asleep or down.
      timeout: LIST_TIMEOUT_MS,
    })

    const items = data.data
      .map((product) => mapProduct(product, categories))
      .filter((part): part is Product => part !== null)
    return { items, total: Number(data.pagination?.total ?? items.length), page, pageSize: limit }
  },

  /** First page only: for blocks that show a handful of products (home page). */
  listParts: async (filters: PartFilters): Promise<Product[]> => (await liveProductsApi.listPartsPage(filters)).items,

  getById: async (id: string): Promise<Product | null> => {
    try {
      const [{ data }, categories] = await Promise.all([
        apiClient.get<ApiProduct>(`/products/${id}`),
        listCategories().catch(() => []),
      ])
      return mapProduct(data, categories)
    } catch (error) {
      // Unpublished / missing products answer 404: the page shows "not found".
      if (getApiErrorStatus(error) === 404) return null
      throw error
    }
  },
}
