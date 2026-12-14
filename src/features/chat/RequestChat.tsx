import { useLayoutEffect, useRef, type FormEvent } from 'react'
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/features/auth'
import { useTranslation } from '@/shared/hooks/useTranslation'
import { Button } from '@/shop/shared/components/ui/button'
import { chatEnabled } from '@/features/realtime/config'
import { useRealtimeConnected } from '@/features/realtime/session'
import { chatInterval } from '@/features/realtime/policy'
import { chatKey, chatError, listMessages, sendMessage } from './api'
import { emptyDraft, useChatDrafts } from './drafts'
import { chronological, hasOlder, matchesRetry, prepareMessage, CHAT_MAX_LENGTH, type SendMessage } from './model'

export function RequestChat({ requestId, rejected }: { requestId: string; rejected: boolean }) {
  const user = useAuthStore(s => s.user)
  if (!chatEnabled || !user?.isVerified || user.role !== 'CUSTOMER') return null
  return <Conversation key={`${user.id}:${requestId}`} owner={user.id} requestId={requestId} rejected={rejected} />
}

function Conversation({ owner, requestId, rejected }: { owner: string; requestId: string; rejected: boolean }) {
  const ar = useTranslation().lang === 'ar'
  const tr = (a: string, e: string) => ar ? a : e
  const qc = useQueryClient()
  const connected = useRealtimeConnected(owner)
  const key = chatKey(owner, requestId)
  const query = useInfiniteQuery({
    queryKey: key,
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => listMessages(owner, requestId, pageParam, signal),
    getNextPageParam: (last, pages) => hasOlder(pages) ? last.pagination.page + 1 : undefined,
    staleTime: 0,
    refetchInterval: chatInterval(connected),
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    retry: (count, error) => count < 1 && (chatError(error).status === 0 || chatError(error).status >= 500),
  })
  const thread = `${owner}:${requestId}`
  const { text: draft, pending, sending, failure } = useChatDrafts(s => s.threads[thread] ?? emptyDraft)
  const patch = useChatDrafts(s => s.patch)
  const messages = chronological(query.data?.pages ?? [])
  const listRef = useRef<HTMLDivElement>(null)
  const followLatest = useRef(true)
  const olderAnchor = useRef<{ height: number; top: number } | null>(null)
  const firstId = messages[0]?.id
  const lastId = messages.at(-1)?.id
  useLayoutEffect(() => {
    const list = listRef.current
    if (!list) return
    if (olderAnchor.current) {
      list.scrollTop = olderAnchor.current.top + Math.max(0, list.scrollHeight - olderAnchor.current.height)
      olderAnchor.current = null
    } else if (followLatest.current) list.scrollTop = list.scrollHeight
  }, [firstId, lastId, messages.length])
  async function loadOlder() {
    const list = listRef.current
    if (list) olderAnchor.current = { height: list.scrollHeight, top: list.scrollTop }
    const result = await query.fetchNextPage()
    // A successful prepend keeps the anchor until layout. On error/no new messages, discard it.
    if (result.isError || chronological(result.data?.pages ?? []).length === messages.length) olderAnchor.current = null
  }
  // An uncertain send might already be committed; its exact UUID/text must survive retries.
  const delivered = pending && messages.some(m => matchesRetry(pending, m, owner))
  async function submit(event: FormEvent) {
    event.preventDefault()
    const state = useChatDrafts.getState().threads[thread] ?? emptyDraft
    if (state.sending || (rejected && !state.pending) || useAuthStore.getState().user?.id !== owner) return
    let body: SendMessage
    try { body = state.pending ?? prepareMessage(state.text, () => crypto.randomUUID()) } catch { patch(thread, { failure: tr('الرسالة يجب أن تكون من 1 إلى 2000 حرف.', 'Message must contain 1–2000 characters.') }); return }
    patch(thread, { pending: body, sending: true, failure: '' })
    const currentAttempt = () => useAuthStore.getState().user?.id === owner && useChatDrafts.getState().threads[thread]?.pending === body
    try {
      await sendMessage(owner, requestId, body)
      if (!currentAttempt()) return
      followLatest.current = true
      patch(thread, { pending: null, text: '', sending: false, failure: '' })
      void qc.invalidateQueries({ queryKey: key })
    } catch (error) {
      if (!currentAttempt()) return
      const { status, code } = chatError(error)
      patch(thread, { failure: code === 'CLIENT_MESSAGE_ID_CONFLICT' ? tr('معرّف الرسالة مستخدم لنص آخر. ابدأ رسالة جديدة بعد التحقق.', 'Message ID conflicts with different text. Check the conversation before starting a new message.') : code === 'INVALID_STATE' ? tr('حالة الطلب لا تسمح برسالة جديدة.', 'Request state does not allow new messages.') : status === 429 ? tr('محاولات كثيرة، انتظر قليلاً ثم أعد المحاولة.', 'Rate limit reached. Wait before retrying.') : status === 403 ? tr('لا يمكن الإرسال بهذه الجلسة. تحقق من صلاحياتك.', 'Cannot send with this session. Check your permissions.') : tr('تعذر تأكيد الإرسال. أعد المحاولة بنفس الرسالة أو تحقق من المحادثة.', 'Send not confirmed. Retry the same message or check the conversation.'), sending: false })
      void qc.invalidateQueries({ queryKey: key })
    } finally { if (currentAttempt()) patch(thread, { sending: false }) }
  }
  return <section className="pi-card my-5 max-w-xl space-y-3 p-6 text-sm" aria-label={tr('محادثة الطلب', 'Request conversation')}>
    <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-bold">{tr('محادثة الطلب المخصص', 'Custom request conversation')}</h2><span className="text-xs text-muted-foreground">{connected ? tr('متصل لحظياً', 'Live connection') : tr('تحديث دوري', 'Periodic refresh')}</span></div>
    {query.isPending && <p className="text-muted-foreground">{tr('جارٍ تحميل الرسائل…', 'Loading messages…')}</p>}
    {query.isError && <p role="alert" className="text-destructive">{tr('تعذر تحميل الرسائل.', 'Could not load messages.')} <button className="underline" type="button" onClick={() => void query.refetch()}>{tr('إعادة المحاولة', 'Retry')}</button></p>}
    {query.hasNextPage && <Button type="button" variant="outline" size="sm" disabled={query.isFetching} onClick={() => void loadOlder()}>{tr('تحميل رسائل أقدم', 'Load older messages')}</Button>}
    <div ref={listRef} onScroll={e => { const el = e.currentTarget; followLatest.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60 }} className="max-h-96 overflow-y-auto space-y-3 rounded-md border border-border p-3" aria-label={tr('الرسائل', 'Messages')}>
      {!messages.length && query.isSuccess && <p className="text-center text-muted-foreground">{tr('لا توجد رسائل بعد.', 'No messages yet.')}</p>}
      {messages.map(message => <div key={message.id} className={`flex ${message.senderId === owner ? 'justify-end' : 'justify-start'}`}><div className={`max-w-[85%] rounded-lg border p-3 ${message.senderId === owner ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'}`}><p className="text-xs font-semibold">{message.senderId === owner ? tr('أنت', 'You') : message.senderRole === 'ADMIN' ? tr('فريق Print It', 'Print It team') : tr('العميل', 'Customer')}</p><p dir="auto" className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{message.text}</p><time dateTime={message.createdAt} className="text-xs opacity-80">{new Date(message.createdAt).toLocaleString(ar ? 'ar' : 'en')}</time></div></div>)}
    </div>
    {rejected && <p className="text-muted-foreground">{tr('الطلب مرفوض. المحادثة للقراءة فقط.', 'Request rejected. Conversation is read-only.')}</p>}
    {(!rejected || pending) && <form className="space-y-2" onSubmit={submit}>
      <label className="block"><span>{tr('رسالتك', 'Your message')}</span><textarea rows={3} maxLength={CHAT_MAX_LENGTH} className="mt-1 w-full rounded-md border border-border bg-background p-3" value={draft} disabled={sending || !!pending || rejected} onChange={e => patch(thread, { text: e.target.value })} /></label>
      <p className="text-xs text-muted-foreground">{draft.trim().length} / {CHAT_MAX_LENGTH}</p>
      {failure && <p className="text-destructive" role="alert">{failure}</p>}
      {delivered && <p role="status">{tr('ظهرت الرسالة في المحادثة. يمكنك إنهاء المحاولة.', 'Message is present in the conversation. You may dismiss the retry.')}</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={sending || (!pending && (!draft.trim() || rejected || !query.isSuccess))}>{sending ? tr('جارٍ الإرسال…', 'Sending…') : pending ? tr('إعادة نفس المحاولة', 'Retry same message') : tr('إرسال', 'Send')}</Button>
        {pending && !sending && <Button type="button" variant="outline" onClick={() => { if (delivered || window.confirm(tr('قد تكون الرسالة أُرسلت بالفعل. هل تريد إلغاء المحاولة؟', 'The message may already have been sent. Abandon this retry?'))) { patch(thread, { pending: null, failure: '', ...(delivered ? { text: '' } : {}) }) } }}>{delivered ? tr('تم', 'Done') : tr('إلغاء المحاولة', 'Abandon retry')}</Button>}
      </div>
    </form>}
  </section>
}
