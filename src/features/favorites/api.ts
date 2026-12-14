import { apiClient } from '@/shared/lib/axios'
import { listCategories, mapProduct, type ApiProduct } from '@/features/products/api/products.live'
import type { Product } from '@/shop/shared/types'

interface FavoritesPage {
  data: ApiProduct[]
  pagination: { page: number; limit: number; total: number }
}

// The API has no membership endpoint; share one list across all heart buttons.
// Fetch pages sequentially, deduplicate by ID and allow cancellation on logout.
export async function listFavorites(signal?: AbortSignal): Promise<Product[]> {
  const categories = await listCategories().catch(() => [])
  const products = new Map<string, Product>()
  const limit = 100
  for (let page = 1; ; page++) {
    const { data } = await apiClient.get<FavoritesPage>('/favorites', { params: { page, limit }, signal })
    for (const raw of data.data) {
      const product = mapProduct(raw, categories)
      if (product) products.set(product.id, product)
    }
    if (!data.data.length || page * data.pagination.limit >= data.pagination.total) break
  }
  return [...products.values()]
}

export async function setFavorite(productId: string, saved: boolean, signal?: AbortSignal) {
  const path = `/favorites/products/${encodeURIComponent(productId)}`
  // Bodyless requests; the shared client attaches the CSRF token.
  if (saved) await apiClient.put(path, undefined, { signal })
  else await apiClient.delete(path, { signal })
}
