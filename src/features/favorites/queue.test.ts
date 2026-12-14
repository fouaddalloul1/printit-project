import { describe, expect, it } from 'vitest'
import type { Product } from '@/shop/shared/types'
import { updateFavorite } from './cache'
import { FavoriteQueue } from './queue'

const item = (id: string): Product => ({ id, name: id, brand: '', category: 'ready', price: 1, rating: 0, reviews: 0, description: '', specs: [] })
const a = item('a'), b = item('b')

function harness(initial: Product[] = []) {
  let items = initial
  let idle = 0, errors = 0
  const requests: { id: string; saved: boolean; signal: AbortSignal; resolve: () => void; reject: () => void }[] = []
  const queue = new FavoriteQueue({
    send: (id, saved, signal) => new Promise<void>((resolve, reject) => requests.push({ id, saved, signal, resolve, reject: () => reject(new Error('Failed')) })),
    publish: (product, saved) => { items = updateFavorite(items, product, saved) },
    onError: () => { errors++ },
    onIdle: () => { idle++ },
  })
  return {
    queue, requests,
    toggle: (product: Product) => queue.toggle(product, items.some((p) => p.id === product.id)),
    ids: () => items.map((p) => p.id),
    idle: () => idle, errors: () => errors,
  }
}

const tick = async () => { await Promise.resolve(); await Promise.resolve() }

describe('favorite intent queue', () => {
  it('updates twice immediately and serializes PUT then DELETE for the same product', async () => {
    const h = harness()
    h.toggle(a); expect(h.ids()).toEqual(['a'])
    h.toggle(a); expect(h.ids()).toEqual([])
    expect(h.requests.map((r) => r.saved)).toEqual([true])
    h.requests[0].resolve(); await tick()
    expect(h.requests.map((r) => r.saved)).toEqual([true, false])
    expect(h.idle()).toBe(0)
    h.requests[1].resolve(); await tick()
    expect(h.ids()).toEqual([]); expect(h.idle()).toBe(1)
  })
  it('coalesces add/remove/add into a single write when the final intent equals the in-flight target', async () => {
    const h = harness()
    h.toggle(a); h.toggle(a); h.toggle(a)
    h.requests[0].resolve(); await tick()
    expect(h.requests.length).toBe(1); expect(h.ids()).toEqual(['a']); expect(h.idle()).toBe(1)
  })
  it('serializes DELETE then PUT for initially saved items', async () => {
    const h = harness([a])
    h.toggle(a); h.toggle(a)
    expect(h.ids()).toEqual(['a']); expect(h.requests.map((r) => r.saved)).toEqual([false])
    h.requests[0].resolve(); await tick()
    expect(h.requests.map((r) => r.saved)).toEqual([false, true])
    h.requests[1].resolve(); await tick()
    expect(h.ids()).toEqual(['a']); expect(h.idle()).toBe(1)
  })
  it('allows different products concurrently and protects settled changes from stale reads', async () => {
    const h = harness()
    h.toggle(a); h.toggle(b)
    expect(h.requests.length).toBe(2)
    h.requests[0].resolve(); await tick()
    expect(h.idle()).toBe(0)
    expect(h.queue.overlay([]).map((p) => p.id).sort()).toEqual(['a', 'b'])
    h.requests[1].resolve(); await tick()
    expect(h.idle()).toBe(1)
  })
  it('rolls back only a failed item and reconciles once after all writes', async () => {
    const h = harness()
    h.toggle(a); h.toggle(b)
    h.requests[0].reject(); await tick()
    expect(h.ids()).toEqual(['b']); expect(h.errors()).toBe(1); expect(h.idle()).toBe(0)
    h.requests[1].resolve(); await tick()
    expect(h.idle()).toBe(1)
  })
  it('explicitly sends newer intent after a failed ambiguous write', async () => {
    const h = harness()
    h.toggle(a); h.toggle(a)
    h.requests[0].reject(); await tick()
    expect(h.requests.map((r) => r.saved)).toEqual([true, false]); expect(h.errors()).toBe(0)
    h.requests[1].resolve(); await tick()
    expect(h.ids()).toEqual([]); expect(h.idle()).toBe(1)
  })
  it('rolls back to last confirmed state after a failed second write', async () => {
    const h = harness()
    h.toggle(a); h.toggle(a)
    h.requests[0].resolve(); await tick()
    h.requests[1].reject(); await tick()
    expect(h.ids()).toEqual(['a']); expect(h.errors()).toBe(1); expect(h.idle()).toBe(1)
  })
  it('aborts and discards queued intent after a session change', async () => {
    const h = harness()
    h.toggle(a); h.toggle(a)
    h.queue.dispose()
    expect(h.requests[0].signal.aborted).toBe(true)
    h.requests[0].resolve(); await tick()
    expect(h.requests.length).toBe(1); expect(h.idle()).toBe(0); expect(h.errors()).toBe(0)
    expect(h.queue.overlay([b])).toEqual([b])
  })
})
