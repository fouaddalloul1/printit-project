import { describe, expect, it } from 'vitest'
import { notificationScopeParams, resolveNotificationScope } from './scope'

describe('notification release scope', () => {
  it.each([undefined, '', 'legacy', 'ALL', 'invalid'])('defaults %s to legacy without query parameter', value => {
    expect(notificationScopeParams(resolveNotificationScope(value))).toEqual({})
  })
  it('opts into the expanded scope explicitly', () => expect(notificationScopeParams(resolveNotificationScope('all'))).toEqual({ scope: 'all' }))
})
