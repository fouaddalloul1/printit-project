import { useEffect, useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { getErrorText } from '@/api/errors'
import { apiClient } from '@/shared/lib/axios'
import { useAuthStore } from '@/features/auth'
import { useTranslation } from '@/shared/hooks/useTranslation'
import { resubmitCustomRequest } from '@/features/services/api/custom-request.api'
import type { CustomRequest, RequestAttachment } from '@/features/services/types/custom-request.types'
import { quoteKeys } from '@/features/quote/api/queryKeys'
import { buildResubmit, initialDraft, measurementKeys, MAX_RESUBMIT_BYTES } from '@/features/quote/lib/resubmit'
import { OrderImageUploader } from '@/features/services/components/order-image-uploader'
import { Button } from '@/shop/shared/components/ui/button'
import { Input } from '@/shop/shared/components/ui/input'

// Fetch only the documented owner-protected endpoint through the existing session client.
export function ExistingPhoto({ requestId, attachment, failed }: { requestId: string; attachment: RequestAttachment; failed: string }) {
  const [url, setUrl] = useState('')
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    let objectUrl = ''
    apiClient.get<Blob>(`/custom-requests/${encodeURIComponent(requestId)}/attachments/${encodeURIComponent(attachment.id)}/content`, { responseType: 'blob', signal: controller.signal }).then(({ data }) => {
      if (controller.signal.aborted) return
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(data.type)) throw new Error('Invalid image')
      objectUrl = URL.createObjectURL(data)
      setUrl(objectUrl)
    }).catch(() => { if (!controller.signal.aborted) setError(true) })
    return () => { controller.abort(); if (objectUrl) URL.revokeObjectURL(objectUrl) }
  }, [requestId, attachment.id, attempt])
  return error ? <button type="button" className="text-xs underline" onClick={() => { setError(false); setAttempt(n => n + 1) }}>{failed}</button> : url ? <img src={url} alt={attachment.fileName} className="aspect-square w-full rounded-md object-cover" /> : <p className="text-xs text-muted-foreground">…</p>
}
export function ResubmitForm({ request }: { request: CustomRequest }) {
  const qc = useQueryClient()
  const userId = useAuthStore(s => s.user?.id)
  const { lang } = useTranslation()
  const ar = lang === 'ar'
  const tr = (arabic: string, english: string) => ar ? arabic : english
  const [draft, setDraft] = useState(() => initialDraft(request))
  const [validation, setValidation] = useState('')
  const submitting = useRef(false)
  const errors: Record<string, string> = {
    STATE: tr('الطلب لم يعد بحاجة لتعديل، أعد تحميل الصفحة', 'The request no longer needs editing. Reload the page'),
    TITLE: tr('العنوان من 3 إلى 180 حرفاً', 'Title must be 3–180 characters'), DESCRIPTION: tr('الوصف المعدّل من 15 إلى 5000 حرف', 'Edited description must be 15–5000 characters'), QUANTITY: tr('الكمية من 1 إلى 100', 'Quantity must be 1–100'), COUNT: tr('يجب أن يبقى من صورة واحدة إلى خمس صور', 'Keep 1–5 images in total'), PHOTO: tr('اختر JPG أو PNG أو WebP حتى 10 MB للصورة', 'Use JPEG, PNG or WebP up to 10 MB each'), MEASUREMENTS: tr('القياسات أكبر من صفر وحتى 2000 مم', 'Dimensions must be greater than 0 and at most 2000 mm'), NOTES: tr('الملاحظات حتى 1000 حرف', 'Notes must be at most 1000 characters'), ATTACHMENTS: tr('أعد تحميل الطلب', 'Reload the request'),
  }
  const mutation = useMutation({
    mutationFn: (payload: ReturnType<typeof buildResubmit>) => {
      if (!userId || useAuthStore.getState().user?.id !== userId) throw new Error('Session changed')
      return resubmitCustomRequest(request.id, payload)
    },
    onMutate: () => qc.cancelQueries({ queryKey: quoteKeys.request(request.id) }),
    onSuccess: (data) => {
      if (useAuthStore.getState().user?.id !== userId) return
      qc.setQueryData(quoteKeys.request(request.id), data)
      void qc.invalidateQueries({ queryKey: quoteKeys.request(request.id) })
      void qc.invalidateQueries({ queryKey: quoteKeys.requests })
    },
    onSettled: () => { submitting.current = false },
  })
  const retainedCount = request.attachments.length - draft.removeIds.length
  const count = retainedCount + draft.photos.length
  const labels = [tr('الطول', 'Length'), tr('العرض', 'Width'), tr('الارتفاع', 'Height'), tr('السماكة', 'Thickness'), tr('قطر الفتحة', 'Hole diameter')]
  return <form className="pi-card mb-5 max-w-xl space-y-4 p-6 text-sm" onSubmit={event => {
    event.preventDefault()
    if (submitting.current || mutation.isPending) return
    setValidation('')
    try { const payload = buildResubmit(request, draft); submitting.current = true; mutation.mutate(payload) } catch (e) { setValidation(errors[e instanceof Error ? e.message : ''] ?? tr('تحقق من البيانات', 'Check the input')) }
  }}>
    <fieldset disabled={mutation.isPending} className="space-y-4">
      <h2 className="font-bold">{tr('استكمال المعلومات المطلوبة', 'Complete requested information')}</h2>
      <label className="block space-y-1"><span>{tr('العنوان', 'Title')}</span><Input value={draft.title} maxLength={180} onChange={e => setDraft(d => ({ ...d, title: e.target.value }))} /></label>
      <label className="block space-y-1"><span>{tr('الوصف (عدّله عند الحاجة فقط)', 'Description (edit only if needed)')}</span><textarea rows={4} maxLength={5000} className="w-full rounded-md border border-border bg-card p-3" value={draft.description} onChange={e => setDraft(d => ({ ...d, description: e.target.value }))} /></label>
      <label className="block space-y-1"><span>{tr('الكمية', 'Quantity')}</span><Input type="number" min={1} max={100} step={1} value={draft.quantity} onChange={e => setDraft(d => ({ ...d, quantity: e.target.value }))} /></label>
      <div className="grid grid-cols-2 gap-3"><h3 className="col-span-2 font-semibold">{tr('القياسات (مم) — اختيارية', 'Dimensions (mm) — optional')}</h3>{measurementKeys.map((key, i) => <label key={key} className="block space-y-1"><span>{labels[i]}</span><Input type="number" step="any" max={2000} value={draft.dimensions[key]} onChange={e => setDraft(d => ({ ...d, dimensions: { ...d.dimensions, [key]: e.target.value } }))} /></label>)}</div>
      <label className="block space-y-1"><span>{tr('ملاحظات القياسات', 'Measurement notes')}</span><Input maxLength={1000} value={draft.notes} onChange={e => setDraft(d => ({ ...d, notes: e.target.value }))} /></label>
      <div className="space-y-2"><h3 className="font-semibold">{tr('الصور المرفقة', 'Attachments')} ({count}/5)</h3><div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {request.attachments.map(a => { const removed = draft.removeIds.includes(a.id); return <div key={a.id} className="min-w-0 rounded-md border border-border p-2"><div className={removed ? 'opacity-40' : ''}><ExistingPhoto requestId={request.id} attachment={a} failed={tr('تعذر عرض الصورة، أعد المحاولة', 'Image failed, retry')} /></div><p className="truncate text-xs" title={a.fileName}>{a.fileName}</p><Button type="button" size="sm" variant="outline" disabled={removed && count >= 5} onClick={() => setDraft(d => ({ ...d, removeIds: removed ? d.removeIds.filter(id => id !== a.id) : [...d.removeIds, a.id] }))}>{removed ? tr('تراجع', 'Undo') : tr('حذف', 'Remove')}</Button></div> })}
      </div>
      <OrderImageUploader
        files={draft.photos}
        retainedCount={retainedCount}
        maxFileSizeBytes={MAX_RESUBMIT_BYTES}
        disabled={mutation.isPending}
        lang={ar ? 'ar' : 'en'}
        onChange={photos => { setValidation(''); setDraft(d => ({ ...d, photos })) }}
      />
      {count >= 5 && <p className="text-xs text-muted-foreground">{tr('لحذف صورة أو استبدالها، اختر حذف أولاً.', 'Remove an image first to replace it.')}</p>}</div>
      {validation && <p className="text-destructive" role="alert">{validation}</p>}
      {mutation.isError && <p className="text-destructive" role="alert">{getErrorText(mutation.error)}</p>}
      <Button type="submit" disabled={count < 1 || count > 5 || mutation.isPending}>{mutation.isPending ? tr('جارٍ الإرسال…', 'Submitting…') : tr('إعادة إرسال الطلب', 'Resubmit request')}</Button>
    </fieldset>
  </form>
}
