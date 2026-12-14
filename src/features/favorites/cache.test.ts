import { describe, expect, it } from 'vitest'
import type { Product } from '@/shop/shared/types'
import { rollbackFavorite, snapshotFavorite, updateFavorite } from './cache'

function item(id: string): Product {
  return { id, name: id, brand: '', category: 'ready', price: 1, rating: 0, reviews: 0, description: '', specs: [] }
}
const a = item('a'), b = item('b'), c = item('c')

describe('optimistic favorite cache', () => {
  it('adds immediately and does not duplicate a product', () => {
    expect(updateFavorite([b], a, true)).toEqual([a, b])
    expect(updateFavorite([a, b], a, true)).toEqual([a, b])
  })
  it('removes immediately', () => {
    expect(updateFavorite([a, b], a, false)).toEqual([b])
  })
  it('rolls back a failed addition without reverting another successful change', () => {
    const before = snapshotFavorite([b], a.id)
    const optimistic = updateFavorite([b], a, true)
    expect(rollbackFavorite(updateFavorite(optimistic, c, true), a.id, before)).toEqual([c, b])
  })
  it('restores a failed removal without undoing a separate removal', () => {
    const before = snapshotFavorite([a, b, c], b.id)
    const optimistic = updateFavorite([a, b, c], b, false)
    expect(rollbackFavorite(updateFavorite(optimistic, c, false), b.id, before)).toEqual([a, b])
  })
})
