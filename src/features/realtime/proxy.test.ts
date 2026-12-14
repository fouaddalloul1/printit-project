import { describe, expect, it, vi } from 'vitest'
import config from '../../../vite.config'

vi.mock('vite', async (importOriginal) => {
  const actual = await importOriginal<typeof import('vite')>()
  return { ...actual, loadEnv: () => ({ VITE_REALTIME_ENABLED: 'true', VITE_PROXY_TARGET: 'http://localhost:3003' }) }
})

describe('local socket proxy', () => {
  it('preserves the socket origin while leaving REST and media proxy behavior intact', async () => {
    if (typeof config !== 'function') throw new Error('Expected Vite config function')
    const resolved = await config({ command: 'serve', mode: 'development' })
    const proxy = resolved.server?.proxy
    expect(proxy?.['/socket.io']).toMatchObject({ target: 'http://localhost:3003', changeOrigin: false, ws: true })
    expect(proxy?.['/api']).toMatchObject({ target: 'http://localhost:3003', changeOrigin: true })
    expect(proxy?.['/media']).toMatchObject({ target: 'http://localhost:3003', changeOrigin: true })
  })
})
