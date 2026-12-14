import { apiClient as api } from '@/shared/lib/axios'
import { useAuthStore } from '@/features/auth'
import { toApiError } from '@/api/errors'
import { MESSAGE_LIMIT, type MessagePage, type ChatMessage, type SendMessage } from './model'

export const chatKey = (owner: string, requestId: string) => ['custom-request-messages', owner, requestId] as const
const path = (id: string) => '/custom-requests/' + encodeURIComponent(id) + '/messages'
const current = (owner: string) => { const u = useAuthStore.getState().user; return u?.id === owner && u.role === 'CUSTOMER' && u.isVerified }
export function chatError(error: unknown) { const info = toApiError(error); return { status: info.status, code: info.code } }
export async function listMessages(owner: string, id: string, page: number, signal: AbortSignal): Promise<MessagePage> {
  if (!current(owner)) throw new Error('Session changed')
  const { data } = await api.get<MessagePage>(path(id), { params: { page, limit: MESSAGE_LIMIT }, signal })
  if (!current(owner)) throw new Error('Session changed')
  return data
}
export async function sendMessage(owner: string, id: string, body: SendMessage): Promise<ChatMessage> {
  if (!current(owner)) throw new Error('Session changed')
  const controller = new AbortController()
  const unsubscribe = useAuthStore.subscribe(() => { if (!current(owner)) controller.abort() })
  try {
    const { data } = await api.post<ChatMessage>(path(id), body, { signal: controller.signal })
    if (!current(owner)) throw new Error('Session changed')
    return data
  } finally { unsubscribe() }
}
