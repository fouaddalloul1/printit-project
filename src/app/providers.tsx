import { useRealtimeSession } from '@/features/realtime/session'
import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router'
import { useAuthStore, useSessionRestore } from '@/features/auth'
import { toApiError } from '@/api/errors'

// Home sections (and later the library) share this cache: a section that was
// already loaded is not requested again for 5 minutes.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60_000,
      // A 4xx answer will not change by asking again.
      retry: (failures, error) => {
        const { status } = toApiError(error)
        return failures < 1 && !(status >= 400 && status < 500)
      },
      refetchOnWindowFocus: false,
    },
  },
})

// Signing out (or switching account) must not leave the previous customer's data cached.
useAuthStore.subscribe((state, previous) => {
  if (previous.user && (previous.user.id !== state.user?.id || previous.user.role !== state.user?.role || !state.user?.isVerified)) queryClient.clear()
})

function RealtimeSession() {
  useRealtimeSession()
  return null
}

export function AppProviders({ children }: { children: ReactNode }) {
  useSessionRestore()
  return (
    <QueryClientProvider client={queryClient}>
      <RealtimeSession />
      <BrowserRouter>{children}</BrowserRouter>
    </QueryClientProvider>
  )
}
