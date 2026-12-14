import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/features/auth'
import { env } from '@/shared/lib/env'
import { useTranslation } from '@/shared/hooks/useTranslation'
import { useToast } from '@/shop/shared/components/ui/toast'
import type { Product } from '@/shop/shared/types'
import { listFavorites, setFavorite } from './api'
import { updateFavorite } from './cache'
import { FavoriteQueue } from './queue'

const favoriteKey = (userId?: string) => ['favorites', userId] as const
// Shared across cards, details and the favorites page, not tied to a component's lifetime.
const queues = new WeakMap<QueryClient, Map<string, FavoriteQueue>>()

function queueFor(client: QueryClient, userId: string, onError: () => void) {
  let byUser = queues.get(client)
  if (!byUser) {
    byUser = new Map()
    queues.set(client, byUser)
  }
  const existing = byUser.get(userId)
  if (existing) return existing
  const key = favoriteKey(userId)
  const sameUser = () => useAuthStore.getState().user?.id === userId && useAuthStore.getState().user?.isVerified
  const queue = new FavoriteQueue({
    send: (productId, saved, signal) => {
      if (!sameUser()) return Promise.reject(new Error('Session changed'))
      return setFavorite(productId, saved, signal)
    },
    publish: (product, saved) => {
      if (!sameUser()) return
      // Cancel stale reads before applying the intent; no await before the UI update.
      void client.cancelQueries({ queryKey: key, exact: true })
      client.setQueryData<Product[]>(key, (old = []) => updateFavorite(old, product, saved))
    },
    onError: () => { if (sameUser()) onError() },
    onIdle: () => {
      unsubscribe()
      byUser.delete(userId)
      if (!sameUser()) return
      // Cancel any GET that began during the batch, then reconcile once.
      void client.cancelQueries({ queryKey: key, exact: true })
      void client.invalidateQueries({ queryKey: key, exact: true })
    },
  })
  const unsubscribe = useAuthStore.subscribe(() => {
    if (sameUser()) return
    queue.dispose()
    byUser.delete(userId)
    unsubscribe()
    void client.cancelQueries({ queryKey: key, exact: true })
    client.removeQueries({ queryKey: key, exact: true })
  })
  byUser.set(userId, queue)
  return queue
}

export function useFavorites() {
  const user = useAuthStore((state) => state.user)
  const client = useQueryClient()
  return useQuery({
    queryKey: favoriteKey(user?.id),
    queryFn: async ({ signal }) => {
      const items = await listFavorites(signal)
      return (user?.id && queues.get(client)?.get(user.id)?.overlay(items)) || items
    },
    enabled: !env.useMockApi && Boolean(user?.isVerified),
    staleTime: 30_000,
  })
}

export function useFavoriteMutation(product: Product) {
  const userId = useAuthStore((state) => state.user?.id)
  const client = useQueryClient()
  const { lang } = useTranslation()
  const { toast } = useToast()
  const toggle = () => {
    if (!userId || useAuthStore.getState().user?.id !== userId || !useAuthStore.getState().user?.isVerified) return
    const items = client.getQueryData<Product[]>(favoriteKey(userId))
    if (!items) return
    queueFor(client, userId, () => toast({ title: lang === 'ar' ? 'تعذر تحديث المفضلة' : 'Could not update favorites', variant: 'error' }))
      .toggle(product, items.some((item) => item.id === product.id))
  }
  return { toggle }
}
