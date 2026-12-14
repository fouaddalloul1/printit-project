/** Events are invalidation signals, not authoritative data. Keep low-frequency reconciliation. */
export function inboxInterval(connected: boolean): number { return connected ? 120_000 : 45_000 }
export function chatInterval(connected: boolean): number { return connected ? 45_000 : 10_000 }
export function chatEventRequestId(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object' || !('customRequestId' in payload)) return null
  const id = payload.customRequestId
  return typeof id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) ? id : null
}
