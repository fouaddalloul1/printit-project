export interface ChatMessage {
  id: string
  customRequestId: string
  senderId: string
  senderRole: 'CUSTOMER' | 'ADMIN'
  clientMessageId: string
  text: string
  createdAt: string
}
export interface MessagePage {
  data: ChatMessage[]
  pagination: { page: number; limit: number; total: number }
}
export interface SendMessage { clientMessageId: string; text: string }
export const MESSAGE_LIMIT = 20
export const CHAT_MAX_LENGTH = 2000
export function prepareMessage(draft: string, newId: () => string): SendMessage {
  const text = draft.trim()
  if (!text || text.length > CHAT_MAX_LENGTH) throw new Error('INVALID_MESSAGE')
  return { clientMessageId: newId(), text }
}
export function chronological(pages: readonly MessagePage[]): ChatMessage[] {
  const unique = new Map<string, ChatMessage>()
  for (const page of pages) for (const message of page.data) unique.set(message.id, message)
  return [...unique.values()].sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
}
export function hasOlder(pages: readonly MessagePage[]): boolean {
  const first = pages[0]
  return !!first && pages.length * first.pagination.limit < first.pagination.total
}
export function matchesRetry(pending: SendMessage, message: ChatMessage, owner: string): boolean {
  return message.senderId === owner && message.clientMessageId === pending.clientMessageId && message.text === pending.text
}
