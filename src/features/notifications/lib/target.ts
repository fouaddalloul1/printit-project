import { NOTIFICATION_TYPES, type AppNotification, type KnownNotificationType } from '../types/notification.types'

export type NotificationKind = 'request' | 'quote' | 'payment' | 'order' | 'generic'
export function notificationKind(type?: string): NotificationKind {
  if (!type || !NOTIFICATION_TYPES.includes(type as KnownNotificationType)) return 'generic'
  if (type.startsWith('REQUEST_')) return 'request'
  if (type.startsWith('QUOTE_')) return 'quote'
  if (type.startsWith('PAYMENT_')) return 'payment'
  if (type.startsWith('ORDER_')) return 'order'
  return 'generic'
}

/** /quote/:id takes a custom request id, not a quote id. Payment events link to the order. */
export function notificationTarget(item: Pick<AppNotification, 'orderId' | 'customRequestId' | 'quoteId'> & { type?: string }): string | null {
  const kind = notificationKind(item.type)
  const order = item.orderId ? `/track/${encodeURIComponent(item.orderId)}` : null
  const request = item.customRequestId ? `/quote/${encodeURIComponent(item.customRequestId)}` : null
  if (kind === 'quote' || kind === 'request') return request ?? '/orders'
  if (kind === 'payment' || kind === 'order') return order ?? '/orders'
  return request ?? order ?? (item.quoteId ? '/orders' : null)
}
