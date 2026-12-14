import type { Product, ProductVariant } from '@/shop/shared/types'

/** Parse major-unit SYP amounts without treating null/empty as zero. */
export function parsePrice(value: unknown): number | null {
  if (typeof value !== 'number' && typeof value !== 'string') return null
  if (typeof value === 'string' && !value.trim()) return null
  const price = Number(value)
  return Number.isFinite(price) && price >= 0 ? price : null
}

/** Quick-add must sell at exactly the advertised starting price. */
export function quickAddVariant(product: Pick<Product, 'variants' | 'startingPrice'>): ProductVariant | undefined {
  if (product.startingPrice == null) return undefined
  return product.variants?.find((item) => item.stock > 0 && item.price === product.startingPrice)
}
