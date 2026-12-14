/** Exact expanded types from OpenAPI; tolerate future types with a generic UI. */
export const NOTIFICATION_TYPES = [
  'ORDER_STATUS_CHANGED', 'REQUEST_SUBMITTED', 'REQUEST_RESUBMITTED',
  'REQUEST_UNDER_REVIEW', 'REQUEST_NEEDS_INFO', 'REQUEST_REJECTED',
  'QUOTE_ISSUED', 'QUOTE_DECLINED', 'QUOTE_EXPIRED', 'QUOTE_ACCEPTED',
  'ORDER_CREATED', 'ORDER_CANCELLED', 'PAYMENT_FAILED', 'PAYMENT_SUCCEEDED',
] as const
export type KnownNotificationType = (typeof NOTIFICATION_TYPES)[number]
export type NotificationType = KnownNotificationType | (string & Record<never, never>)

/** Legacy responses omit the three extra ids; expanded responses include nullable ids. */
export interface AppNotification {
  id: string
  orderId?: string | null
  customRequestId?: string | null
  quoteId?: string | null
  paymentAttemptId?: string | null
  type: NotificationType
  title: string
  message: string
  readAt: string | null
  createdAt: string
}

export interface NotificationsResponse {
  data: AppNotification[]
  pagination: { page: number; limit: number; total: number }
}
