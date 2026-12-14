import { describe, expect, it } from 'vitest'
import { chronological, hasOlder, matchesRetry, prepareMessage, type ChatMessage, type MessagePage } from './model'

const make = (id: string, createdAt = '2026-12-09T10:00:00.000Z', senderId = 'owner'): ChatMessage => ({ id, createdAt, senderId, senderRole: 'CUSTOMER', customRequestId: 'request', clientMessageId: 'uuid', text: 'hello' })
const page = (data: ChatMessage[], n = 1, total = data.length): MessagePage => ({ data, pagination: { page: n, limit: 20, total } })
describe('custom request chat contract', () => {
  it('trims text and assigns one ID', () => expect(prepareMessage(' hello  ', () => 'uuid')).toEqual({ text: 'hello', clientMessageId: 'uuid' }))
  it('rejects whitespace-only text', () => expect(() => prepareMessage(' \n ', () => 'id')).toThrow('INVALID_MESSAGE'))
  it('accepts 2000 characters', () => expect(prepareMessage('a'.repeat(2000), () => 'id').text.length).toBe(2000))
  it('rejects more than 2000 characters', () => expect(() => prepareMessage('a'.repeat(2001), () => 'id')).toThrow('INVALID_MESSAGE'))
  it('reverses newest-first pages into chronological order', () => expect(chronological([page([make('c', '2026-12-09T12:00:00Z'), make('b')]), page([make('a', '2026-12-09T09:00:00Z')], 2)]).map(m => m.id)).toEqual(['a', 'b', 'c']))
  it('uses ascending ID for tied timestamps', () => expect(chronological([page([make('b'), make('a')])]).map(m => m.id)).toEqual(['a', 'b']))
  it('deduplicates across shifted pages', () => expect(chronological([page([make('b')]), page([make('b'), make('a')], 2)]).map(m => m.id)).toEqual(['a', 'b']))
  it('handles empty conversations', () => expect(chronological([])).toEqual([]))
  it('offers older pages only while total exceeds loaded capacity', () => { expect(hasOlder([page([], 1, 21)])).toBe(true); expect(hasOlder([page([], 1, 21), page([], 2, 21)])).toBe(false); expect(hasOlder([])).toBe(false) })
  it('reconciles an uncertain send only with the same sender, ID and text', () => { const body = prepareMessage('hello', () => 'uuid'); expect(matchesRetry(body, make('server-id'), 'owner')).toBe(true); expect(matchesRetry(body, make('server-id', undefined, 'other'), 'owner')).toBe(false); expect(matchesRetry({ ...body, text: 'different' }, make('server-id'), 'owner')).toBe(false); expect(matchesRetry({ ...body, clientMessageId: 'different' }, make('server-id'), 'owner')).toBe(false) })
})
