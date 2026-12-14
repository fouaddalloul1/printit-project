import { describe, expect, it } from 'vitest'
import { parsePrice, quickAddVariant } from './pricing'
import { formatLs } from './format'

describe('catalog price', () => {
  it('distinguishes no price from a valid zero', () => {
    expect(parsePrice(null)).toBeNull()
    expect(parsePrice('')).toBeNull()
    expect(parsePrice(undefined)).toBeNull()
    expect(parsePrice('0.00')).toBe(0)
    expect(parsePrice('12500.25')).toBe(12500.25)
    expect(parsePrice('bad')).toBeNull()
  })
  it('adds only an available variant at the displayed price', () => {
    const variants = [{ id: 'out', price: 10, stock: 0 }, { id: 'higher', price: 30, stock: 1 }, { id: 'correct', price: 10, stock: 2 }]
    expect(quickAddVariant({ variants, startingPrice: 10 })?.id).toBe('correct')
    expect(quickAddVariant({ variants: variants.slice(0, 2), startingPrice: 10 })).toBeUndefined()
    expect(quickAddVariant({ variants, startingPrice: null })).toBeUndefined()
  })
  it('keeps SYP major units and decimal amounts', () => {
    expect(formatLs(12500.25, 'en')).toBe('12,500.25 SYP')
    expect(formatLs(0, 'ar')).toBe('0 ل.س')
  })
})
