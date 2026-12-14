import { inboxInterval } from '@/features/realtime/policy'
import { useRealtimeConnected } from '@/features/realtime/session'
import { useCallback } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/features/auth'
import { notificationsApi, notificationScope } from '../api/notifications.api'

// Cancel a queued/in-flight write when the active account changes. The server
// remains responsible for authorization; cancellation cannot undo committed writes.
async function forAccount<T>(owner: string | undefined, action: (owner: string, signal: AbortSignal) => Promise<T>): Promise<T> {
  if (!owner || useAuthStore.getState().user?.id !== owner) throw new Error('Notification session changed')
  const controller = new AbortController()
  const unsubscribe = useAuthStore.subscribe(state => {
    if (state.user?.id !== owner) controller.abort()
  })
  try { return await action(owner, controller.signal) }
  finally { unsubscribe() }
}

export function useNotifications(enabled: boolean, page = 1) {
  const userId = useAuthStore((state) => state.user?.id)
  const notificationsKey = ['notifications', userId, notificationScope] as const
  const queryClient = useQueryClient()
  const connected = useRealtimeConnected(userId)
  const active = enabled && Boolean(userId)
  const list = useQuery({
    queryKey: [...notificationsKey, 'list', page],
    queryFn: ({ signal }) => notificationsApi.list(userId!, page, 20, signal),
    enabled: active,
    // Even a connected socket can drop best-effort events. Reconcile occasionally.
    refetchInterval: active ? inboxInterval(connected) : false,
    refetchIntervalInBackground: false,
    refetchOnReconnect: true,
    refetchOnWindowFocus: true,
    staleTime: 0,
  })
  const unread = useQuery({
    queryKey: [...notificationsKey, 'unread-count'],
    queryFn: ({ signal }) => notificationsApi.unreadCount(userId!, signal),
    enabled: active,
    // Even a connected socket can drop best-effort events. Reconcile occasionally.
    refetchInterval: active ? inboxInterval(connected) : false,
    refetchIntervalInBackground: false,
    refetchOnReconnect: true,
    refetchOnWindowFocus: true,
    staleTime: 0,
  })
  // Reuse this REST refresh for the future notification event / reconnect.
  const refresh = useCallback(() => {
    if (!userId || useAuthStore.getState().user?.id !== userId) return Promise.resolve()
    return queryClient.invalidateQueries({ queryKey: ['notifications', userId, notificationScope] })
  }, [queryClient, userId])
  const markRead = useMutation({ mutationFn: (id: string) => forAccount(userId, (owner, signal) => notificationsApi.markRead(owner, id, signal)), onSuccess: refresh })
  const markAllRead = useMutation({ mutationFn: () => forAccount(userId, notificationsApi.markAllRead), onSuccess: refresh })
  return { list, unread, markRead, markAllRead, refresh }
}
