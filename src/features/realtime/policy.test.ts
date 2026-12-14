import { describe, expect, it } from 'vitest'
import { chatEventRequestId, chatInterval, inboxInterval } from './policy'

describe('realtime fallback policy', () => {
  it('keeps the existing 45-second inbox fallback and slower reconciliation while connected', () => { expect(inboxInterval(false)).toBe(45000); expect(inboxInterval(true)).toBe(120000) })
  it('polls the open chat even when the socket is unavailable', () => { expect(chatInterval(false)).toBe(10000); expect(chatInterval(true)).toBe(45000) })
  it('accepts the documented chat event payload', () => { const id = '94b7f068-4405-46f9-af65-6c5c9b0d6b7f'; expect(chatEventRequestId({ customRequestId: id })).toBe(id) })
  it('ignores malformed events', () => { for (const value of [null, undefined, 'x', {}, { customRequestId: 3 }, { customRequestId: 'not-uuid' }]) expect(chatEventRequestId(value)).toBeNull() })
})
