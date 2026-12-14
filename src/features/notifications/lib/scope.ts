/** Omit the query parameter for servers that only implement fulfillment notifications. */
export type NotificationScope = 'legacy' | 'all'

export function resolveNotificationScope(value: unknown): NotificationScope {
  return value === 'all' ? 'all' : 'legacy'
}

export function notificationScopeParams(scope: NotificationScope): { scope?: 'all' } {
  return scope === 'all' ? { scope: 'all' } : {}
}
