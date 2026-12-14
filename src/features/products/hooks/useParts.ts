import { useQuery } from '@tanstack/react-query'
import { useDebounce } from '@/shop/shared/hooks'
import type { PartFilters } from '@/shop/shared/types'
import { productsApi } from '@/features/products/api/products.api'
import { productKeys } from '@/features/products/api/queryKeys'
import { PARTS_PAGE_SIZE } from '@/features/products/lib/paginate'

/** One page of the library. Changing page / filters sends exactly one request. */
export function useParts(filters: PartFilters = {}) {
  const search = useDebounce(filters.search ?? '', 300)
  const kinds = filters.kinds ?? []
  const categoryId = filters.categoryId
  const page = filters.page ?? 1
  const limit = filters.limit ?? PARTS_PAGE_SIZE

  return useQuery({
    queryKey: productKeys.list({ search, kinds: kinds.join(','), categoryId, page, limit }),
    queryFn: () => productsApi.listPartsPage({ search, kinds, categoryId, page, limit }),
    // Keep the previous page on screen while the next one loads: no flicker, no empty grid.
    placeholderData: (previous) => previous,
    staleTime: 60_000,
  })
}
