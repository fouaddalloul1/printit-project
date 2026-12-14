import { env } from '@/shared/lib/env'
import { apiClient } from '@/shop/shared/lib/axios'
import type { PartFilters, PartsPage, Product } from '@/shop/shared/types'
import { getFallbackPart, getFallbackParts } from '@/features/products/lib/fallback'
import { paginate } from '@/features/products/lib/paginate'
import { liveProductsApi } from '@/features/products/api/products.live'

const mockProductsApi = {
  listPartsPage: async (filters: PartFilters): Promise<PartsPage> => {
    const parts = (
      await apiClient.get<Product[]>('/parts', {
        params: {
          search: filters.search,
          kinds: filters.kinds?.join(','),
        },
      })
    ).data
    return paginate(parts, filters.page, filters.limit)
  },

  getById: async (id: string): Promise<Product | null> =>
    (await apiClient.get<Product | null>(`/products/${id}`)).data,
}

/**
 * Real backend with a local safety net: if the request fails, or the catalog is empty and nothing
 * was searched for, the library shows the demo models in the same design instead of an error page.
 */
const liveProductsApiWithFallback = {
  listPartsPage: async (filters: PartFilters): Promise<PartsPage> => {
    try {
      const result = await liveProductsApi.listPartsPage(filters)
      const isFiltered = Boolean(filters.search?.trim()) || (filters.kinds?.length ?? 0) > 0 || Boolean(filters.categoryId)
      if (result.total === 0 && !isFiltered) return paginate(getFallbackParts(filters), filters.page, filters.limit)
      return result
    } catch (error) {
      if (filters.categoryId) throw error
      return paginate(getFallbackParts(filters), filters.page, filters.limit)
    }
  },

  getById: async (id: string): Promise<Product | null> => {
    try {
      return (await liveProductsApi.getById(id)) ?? getFallbackPart(id)
    } catch (error) {
      const fallback = getFallbackPart(id)
      if (fallback) return fallback
      throw error
    }
  },
}

/** Real backend (GET /products, /categories) unless VITE_USE_MOCK_API=true. */
export const productsApi = env.useMockApi ? mockProductsApi : liveProductsApiWithFallback
