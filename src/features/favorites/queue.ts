import type { Product } from '@/shop/shared/types'
import { updateFavorite } from './cache'

type Entry = {
  product: Product
  confirmed: boolean
  desired: boolean
  revision: number
  running: boolean
}

type QueueCallbacks = {
  send: (productId: string, saved: boolean, signal: AbortSignal) => Promise<void>
  publish: (product: Product, saved: boolean) => void
  onError: () => void
  onIdle: () => void
}

/** One worker per product; intermediate clicks collapse into the latest intent. */
export class FavoriteQueue {
  private entries = new Map<string, Entry>()
  private controller = new AbortController()
  private disposed = false

  constructor(private callbacks: QueueCallbacks) {}

  toggle(product: Product, currentlySaved: boolean) {
    if (this.disposed) return
    let entry = this.entries.get(product.id)
    if (!entry) {
      entry = { product, confirmed: currentlySaved, desired: currentlySaved, revision: 0, running: false }
      this.entries.set(product.id, entry)
    }
    entry.desired = !entry.desired
    entry.revision++
    this.callbacks.publish(product, entry.desired)
    if (!entry.running) void this.drain(entry)
  }

  /** A background GET must not replace the user's latest intent while writes drain. */
  overlay(items: Product[]): Product[] {
    for (const entry of this.entries.values()) {
      items = updateFavorite(items, entry.product, entry.desired)
    }
    return items
  }

  dispose() {
    this.disposed = true
    this.controller.abort()
    this.entries.clear()
  }

  private async drain(entry: Entry) {
    entry.running = true
    let uncertain = false
    while (!this.disposed && (uncertain || entry.confirmed !== entry.desired)) {
      const target = entry.desired
      const revision = entry.revision
      try {
        await this.callbacks.send(entry.product.id, target, this.controller.signal)
        if (this.disposed) return
        entry.confirmed = target
        uncertain = false
      } catch {
        if (this.disposed) return
        // A timeout may happen after the server committed. If the user clicked
        // again, explicitly send their newest intent even if it equals our last
        // confirmed value. Otherwise roll back and reconcile from the server.
        if (entry.revision !== revision) {
          uncertain = true
          continue
        }
        entry.desired = entry.confirmed
        this.callbacks.publish(entry.product, entry.confirmed)
        this.callbacks.onError()
        break
      }
    }
    if (this.disposed) return
    entry.running = false
    // Keep settled entries in the overlay until ALL products finish, so a GET
    // during an unrelated product's mutation cannot undo a successful change.
    if (![...this.entries.values()].some((item) => item.running)) {
      this.callbacks.onIdle()
      this.dispose()
    }
  }
}
