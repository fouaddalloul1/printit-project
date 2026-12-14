/** Query keys of the products feature, in one place so invalidation never misses one. */
export const productKeys = {
  all: ['parts'] as const,
  list: (params: { search: string; kinds: string; categoryId?: string; page: number; limit: number }) =>
    ['parts', 'list', params] as const,
  detail: (id: string | undefined) => ['parts', 'detail', id] as const,
}
