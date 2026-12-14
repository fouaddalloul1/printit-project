import type { Product } from '@/shop/shared/types'

export type FavoriteSnapshot = { previous?: Product; index: number }

export function snapshotFavorite(items: Product[], productId: string): FavoriteSnapshot {
  const index = items.findIndex((item) => item.id === productId)
  return { previous: index < 0 ? undefined : items[index], index }
}

export function updateFavorite(items: Product[], product: Product, saved: boolean): Product[] {
  if (!saved) return items.filter((item) => item.id !== product.id)
  if (items.some((item) => item.id === product.id)) return items
  return [product, ...items]
}

// Restore only the failed product, not the entire array: another product may have
// been successfully changed while this request was pending.
export function rollbackFavorite(items: Product[], productId: string, snapshot: FavoriteSnapshot): Product[] {
  const next = items.filter((item) => item.id !== productId)
  if (snapshot.previous) next.splice(snapshot.index, 0, snapshot.previous)
  return next
}
