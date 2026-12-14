import path from 'path'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'

// Deployed backend (Render). Swagger: https://print-it-g3bv.onrender.com/api/docs
const DEPLOYED_BACKEND = 'https://print-it-g3bv.onrender.com'

export default defineConfig(({ mode }) => {
  // Where /api is forwarded. Default: the deployed backend. For a backend on this machine
  // set VITE_PROXY_TARGET=http://localhost:3003 in .env.
  const env = loadEnv(mode, process.cwd(), '')
  const apiTarget = env.VITE_PROXY_TARGET || DEPLOYED_BACKEND
  const isHttpsTarget = apiTarget.startsWith('https://')

  const proxyOptions = {
    target: apiTarget,
    changeOrigin: true,
    secure: isHttpsTarget,
  }

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },
    build: {
      rollupOptions: {
        output: {
          // Split heavy libraries out of the main bundle so they cache separately.
          // The printer itself is already lazy; keep Three.js in its own lazy vendor chunk.
          manualChunks(id: string) {
            if (!id.includes('node_modules')) return undefined
            if (id.includes('/node_modules/three/')) return 'three-vendor'
            if (/node_modules\/(react|react-dom|react-router|scheduler)\//.test(id)) return 'react-vendor'
            if (id.includes('@tanstack')) return 'query-vendor'
            if (id.includes('react-hook-form') || id.includes('/zod/') || id.includes('@hookform')) return 'forms-vendor'
            return undefined
          },
        },
      },
    },
    server: {
      // The backend's CORS allows FRONTEND_URL (localhost:3002 / 3001). Use the same hostname
      // (`localhost`, not `127.0.0.1`) or the session cookie will not be sent.
      port: 3002,
      // Fail loudly instead of moving to another port the backend's CORS does not allow.
      strictPort: true,
      proxy: {
        ...(env.VITE_REALTIME_ENABLED === 'true' ? {
          '/socket.io': { ...proxyOptions, changeOrigin: false, ws: true },
        } : {}),
        // The session cookie is SameSite=Strict: calling /api through the dev server
        // keeps the browser and the API on the same origin.
        // Product images are served from the server root (swagger: GET /media/{key}).
        '/media': proxyOptions,
        '/api': {
          ...proxyOptions,
          configure: (proxy) => {
            // A remote (https) backend marks `sid` as Secure, which plain-http localhost
            // may refuse (Safari). In dev only, drop that flag so the session sticks.
            if (!isHttpsTarget) return
            proxy.on('proxyRes', (proxyRes) => {
              const cookies = proxyRes.headers['set-cookie']
              if (cookies) {
                proxyRes.headers['set-cookie'] = cookies.map((cookie) =>
                  cookie.replace(/;\s*Secure/gi, ''),
                )
              }
            })
          },
        },
      },
    },
  }
})
