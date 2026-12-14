import { apiClient } from '@/shared/lib/axios'
import { env } from '@/shared/lib/env'
import { notificationScopeParams, resolveNotificationScope } from '../lib/scope'
import type { AppNotification, NotificationsResponse } from '../types/notification.types'

// Release switch: all four operations use this same scope, never independent fallback.
export const notificationScope = resolveNotificationScope(import.meta.env.VITE_NOTIFICATION_SCOPE)
const scopeParams = notificationScopeParams(notificationScope)

/** Mock data only when the whole app runs in mock mode (VITE_USE_MOCK_API=true). Otherwise the real backend is used. */
const USE_MOCK_NOTIFICATIONS = env.useMockApi

const mockSeed: AppNotification[] = [
  { id: 'mock-1', orderId: 'ORD-1024', type: 'ORDER_STATUS_CHANGED', title: 'طلبك جاهز للتسليم', message: 'انتهينا من تجهيز القطعة الخاصة بك.', readAt: null, createdAt: new Date(Date.now() - 2 * 60_000).toISOString() },
  { id: 'mock-2', orderId: 'ORD-1023', type: 'ORDER_STATUS_CHANGED', title: 'تم شحن طلبك', message: 'طلبك الآن في طريقه إليك.', readAt: null, createdAt: new Date(Date.now() - 15 * 60_000).toISOString() },
  { id: 'mock-3', orderId: 'ORD-1022', type: 'ORDER_STATUS_CHANGED', title: 'طلبك قيد التحضير', message: 'بدأنا العمل على طلبك.', readAt: new Date(Date.now() - 60 * 60_000).toISOString(), createdAt: new Date(Date.now() - 60 * 60_000).toISOString() },
]

const mockByOwner = new Map<string, AppNotification[]>()
function mockInbox(owner: string) {
  let inbox = mockByOwner.get(owner)
  if (!inbox) {
    inbox = mockSeed.map(item => ({ ...item }))
    mockByOwner.set(owner, inbox)
  }
  return inbox
}

const mockApi = {
  async list(owner: string, page = 1, limit = 20): Promise<NotificationsResponse> {
    const start = (page - 1) * limit
    return { data: mockInbox(owner).slice(start, start + limit).map(item => ({ ...item })), pagination: { page, limit, total: mockInbox(owner).length } }
  },
  async unreadCount(owner: string): Promise<number> {
    return mockInbox(owner).filter((item) => !item.readAt).length
  },
  async markRead(owner: string, id: string): Promise<AppNotification> {
    const item = mockInbox(owner).find((notification) => notification.id === id)
    if (!item) throw new Error('Notification not found')
    item.readAt ??= new Date().toISOString()
    return { ...item }
  },
  async markAllRead(owner: string): Promise<{ updatedCount: number }> {
    let updatedCount = 0
    mockInbox(owner).forEach((item) => {
      if (!item.readAt) { item.readAt = new Date().toISOString(); updatedCount += 1 }
    })
    return { updatedCount }
  },
}

export const notificationsApi = {
  list: async (owner: string, page = 1, limit = 20, signal?: AbortSignal) => {
    if (USE_MOCK_NOTIFICATIONS) return mockApi.list(owner, page, limit)
    const { data } = await apiClient.get<NotificationsResponse>('/notifications', { params: { page, limit, ...scopeParams }, signal })
    return data
  },
  unreadCount: async (owner: string, signal?: AbortSignal) => {
    if (USE_MOCK_NOTIFICATIONS) return mockApi.unreadCount(owner)
    const { data } = await apiClient.get<{ count: number }>('/notifications/unread-count', { params: scopeParams, signal })
    return data.count
  },
  markRead: async (owner: string, id: string, signal?: AbortSignal) => {
    if (USE_MOCK_NOTIFICATIONS) return mockApi.markRead(owner, id)
    const { data } = await apiClient.patch<AppNotification>(`/notifications/${encodeURIComponent(id)}/read`, undefined, { params: scopeParams, signal })
    return data
  },
  markAllRead: async (owner: string, signal?: AbortSignal) => {
    if (USE_MOCK_NOTIFICATIONS) return mockApi.markAllRead(owner)
    const { data } = await apiClient.patch<{ updatedCount: number }>('/notifications/read-all', undefined, { params: scopeParams, signal })
    return data
  },
}
