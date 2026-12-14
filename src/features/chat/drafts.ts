import { create } from 'zustand'
import { useAuthStore } from '@/features/auth'
import type { SendMessage } from './model'

interface DraftState { text: string; pending: SendMessage | null; sending: boolean; failure: string }
export const emptyDraft: DraftState = { text: '', pending: null, sending: false, failure: '' }
interface DraftStore { threads: Record<string, DraftState>; patch: (key: string, patch: Partial<DraftState>) => void }
export const useChatDrafts = create<DraftStore>(set => ({
  threads: {},
  patch: (key, patch) => set(state => ({ threads: { ...state.threads, [key]: { ...(state.threads[key] ?? emptyDraft), ...patch } } })),
}))
// A route change keeps the draft; changing/logout/revoking the account destroys all drafts.
useAuthStore.subscribe((state, previous) => {
  if (previous.user && (state.user?.id !== previous.user.id || state.user?.role !== previous.user.role || !state.user?.isVerified)) {
    useChatDrafts.setState({ threads: {} })
  }
})
