import { describe, expect, it } from 'vitest'
import { notificationKind, notificationTarget } from './target'
import { NOTIFICATION_TYPES } from '../types/notification.types'

describe('notification routing', () => {
  it.each(NOTIFICATION_TYPES)('routes %s to the correct resource', type => {
    const request = type.startsWith('QUOTE_') || type.startsWith('REQUEST_')
    expect(notificationTarget({ type, customRequestId: 'r', quoteId: 'q', orderId: 'o' })).toBe(request ? '/quote/r' : '/track/o')
  })
  it('keeps the existing order route', () => expect(notificationTarget({ type: 'ORDER_STATUS_CHANGED', orderId: 'a' })).toBe('/track/a'))
  it('uses the request id, not quote id', () => expect(notificationTarget({ type: 'QUOTE_ISSUED', customRequestId: 'r', quoteId: 'q' })).toBe('/quote/r'))
  it('falls back safely when quote lacks request id', () => expect(notificationTarget({ type: 'QUOTE_ISSUED', quoteId: 'q', orderId: 'o' })).toBe('/orders'))
  it('falls back safely when payment lacks order id', () => expect(notificationTarget({ type: 'PAYMENT_FAILED', orderId: null })).toBe('/orders'))
  it('renders no link for a generic notification', () => expect(notificationTarget({ type: 'FUTURE_EVENT', orderId: null })).toBeNull())
  it('uses existing ids for unknown future types', () => expect(notificationTarget({ type: 'QUOTE_FUTURE', orderId: 'o' })).toBe('/track/o'))
  it('keeps unknown type generic', () => expect(notificationKind('QUOTE_FUTURE')).toBe('generic'))
  it('encodes path segments', () => expect(notificationTarget({ type: 'REQUEST_SUBMITTED', customRequestId: 'r/2' })).toBe('/quote/r%2F2'))
})
