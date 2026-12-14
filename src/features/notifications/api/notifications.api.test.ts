import { afterEach, describe, expect, it, vi } from 'vitest'

const transport = vi.hoisted(() => ({ get: vi.fn(), patch: vi.fn(), mock: false }))
vi.mock('@/shared/lib/axios', () => ({ apiClient: { get: transport.get, patch: transport.patch } }))
vi.mock('@/shared/lib/env', () => ({ env: { get useMockApi() { return transport.mock } } }))
afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); vi.clearAllMocks(); transport.mock = false })

describe('notification REST contract', () => {
  it.each(['legacy', 'all'])('uses %s consistently for all four operations', async scope => {
    vi.stubEnv('VITE_NOTIFICATION_SCOPE', scope)
    transport.get.mockResolvedValue({ data: { count: 2, data: [], pagination: { page: 2, limit: 20, total: 0 } } })
    transport.patch.mockResolvedValue({ data: { updatedCount: 1 } })
    const { notificationsApi } = await import('./notifications.api')
    const params = scope === 'all' ? { scope: 'all' } : {}
    const signal = new AbortController().signal
    await notificationsApi.list('owner', 2, 20, signal)
    await notificationsApi.unreadCount('owner', signal)
    await notificationsApi.markRead('owner', 'id', signal)
    await notificationsApi.markAllRead('owner', signal)
    expect(transport.get).toHaveBeenNthCalledWith(1, '/notifications', { params: { page: 2, limit: 20, ...params }, signal })
    expect(transport.get).toHaveBeenNthCalledWith(2, '/notifications/unread-count', { params, signal })
    expect(transport.patch).toHaveBeenNthCalledWith(1, '/notifications/id/read', undefined, { params, signal })
    expect(transport.patch).toHaveBeenNthCalledWith(2, '/notifications/read-all', undefined, { params, signal })
  })
  it('does not silently retry a rejected expanded write in legacy scope', async () => {
    vi.stubEnv('VITE_NOTIFICATION_SCOPE', 'all')
    transport.patch.mockRejectedValueOnce(new Error('unsupported scope'))
    const { notificationsApi } = await import('./notifications.api')
    await expect(notificationsApi.markAllRead('owner')).rejects.toThrow('unsupported scope')
    expect(transport.patch).toHaveBeenCalledTimes(1)
  })
  it('isolates mock read state and keeps readAt stable', async () => {
    transport.mock = true
    const { notificationsApi } = await import('./notifications.api')
    const first = await notificationsApi.markRead('a', 'mock-1')
    expect((await notificationsApi.markRead('a', 'mock-1')).readAt).toBe(first.readAt)
    expect(await notificationsApi.unreadCount('b')).toBe(2)
    expect(await notificationsApi.unreadCount('a')).toBe(1)
    expect(await notificationsApi.markAllRead('a')).toEqual({ updatedCount: 1 })
    expect(await notificationsApi.markAllRead('a')).toEqual({ updatedCount: 0 })
    expect(await notificationsApi.unreadCount('b')).toBe(2)
    expect(transport.get).not.toHaveBeenCalled()
    expect(transport.patch).not.toHaveBeenCalled()
  })
})
