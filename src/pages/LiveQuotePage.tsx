import { RequestChat } from '@/features/chat/RequestChat'
import { useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { getErrorText } from '@/api/errors'
import { ExistingPhoto, ResubmitForm } from '@/features/quote/components/ResubmitForm'
import { useTranslation } from '@/shared/hooks/useTranslation'
import { useLiveQuote } from '@/features/quote/hooks/useLiveQuote'
import { type ShippingAddress } from '@/features/quote/api/quote.live'
import { Container, PageHeading } from '@/shop/shared/components/layout'
import { Button } from '@/shop/shared/components/ui/button'
import { Input } from '@/shop/shared/components/ui/input'
import { PageSpinner } from '@/shop/shared/components/ui/spinner'
import { formatLs } from '@/features/products'

const FIELDS: Array<{ name: keyof ShippingAddress; label: string; min: number }> = [
  { name: 'recipientName', label: 'الاسم الكامل', min: 2 },
  { name: 'phone', label: 'رقم الجوال', min: 5 },
  { name: 'city', label: 'المدينة / المحافظة', min: 2 },
  { name: 'details', label: 'الشارع ورقم البناء', min: 4 },
]

/** A custom request and its quote, from the real backend. The id is the request id. */
export function LiveQuotePage() {
  const { lang } = useTranslation()
  const ar = lang === 'ar'
  const { id = '' } = useParams<{ id: string }>()
  const [address, setAddress] = useState<ShippingAddress>({ recipientName: '', phone: '', city: '', details: '' })
  const { request, quote, canDecide, shipping, accept, decline } = useLiveQuote(id, address)

  if (request.isLoading) {
    return (
      <Container className="py-16">
        <PageSpinner />
      </Container>
    )
  }

  if (!request.data) {
    return (
      <Container className="pt-10 pb-16">
        <PageHeading title={ar ? 'تعذر تحميل الطلب.' : 'Could not load request.'} description={ar ? 'تأكد من الرابط أو أعد المحاولة.' : 'Check the link or retry.'} />
        <div className="flex gap-2"><Button onClick={() => void request.refetch()}>{ar ? 'إعادة المحاولة' : 'Retry'}</Button><Button variant="outline" render={<Link to="/orders" />}>{ar ? 'طلباتي' : 'My orders'}</Button></div>
      </Container>
    )
  }

  const data = quote.data
  const details = request.data
  const { status, reviewNote, rejectionReason } = details
  const tr = (a: string, e: string) => ar ? a : e
  const labels = { SUBMITTED: tr('مُقدّم', 'Submitted'), UNDER_REVIEW: tr('قيد المراجعة', 'Under review'), NEEDS_INFO: tr('بحاجة لمعلومات إضافية', 'Needs information'), REJECTED: tr('مرفوض', 'Rejected'), QUOTED: tr('تم التسعير', 'Quoted') }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    accept.mutate()
  }

  return (
    <Container className="pt-10 pb-16 sm:pt-14">
      <PageHeading title={details.title} description={labels[status] ?? status} />
      <section className="pi-card mb-5 max-w-xl space-y-3 p-6 text-sm">
        <h2 className="font-bold">{tr('تفاصيل الطلب', 'Request details')}</h2>
        <p dir="auto" className="whitespace-pre-wrap break-words">{details.description}</p>
        <p>{tr('الكمية', 'Quantity')}: {details.quantity}</p>
        {(details.preferredMaterial || details.preferredColor) && <p>{tr('الخامة / اللون المفضل', 'Preferred material / color')}: {[details.preferredMaterial, details.preferredColor].filter(Boolean).join(' / ')}</p>}
        {details.measurements && <div><h3 className="font-semibold">{tr('القياسات (مم)', 'Measurements (mm)')}</h3>{([['lengthMm', tr('الطول', 'Length')], ['widthMm', tr('العرض', 'Width')], ['heightMm', tr('الارتفاع', 'Height')], ['thicknessMm', tr('السماكة', 'Thickness')], ['holeDiameterMm', tr('قطر الفتحة', 'Hole diameter')]] as const).map(([field, label]) => details.measurements?.[field] != null && <p key={field}>{label}: {details.measurements[field]}</p>)}{details.measurements.notes && <p className="whitespace-pre-wrap">{details.measurements.notes}</p>}</div>}
        {(reviewNote || rejectionReason) && <p className="whitespace-pre-wrap" role="status">{tr('ملاحظات المراجعة', 'Review notes')}: {rejectionReason || reviewNote}</p>}
        {status !== 'NEEDS_INFO' && details.attachments.length > 0 && <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{details.attachments.map(a => <ExistingPhoto key={a.id} requestId={details.id} attachment={a} failed={tr('تعذر عرض الصورة، أعد المحاولة', 'Image failed, retry')} />)}</div>}
      </section>
      {request.isError && <p role="alert" className="mb-3 text-destructive">{tr('تعذر تحديث حالة الطلب.', 'Could not refresh request status.')} <button type="button" className="underline" onClick={() => void request.refetch()}>{tr('إعادة المحاولة', 'Retry')}</button></p>}
      {status === 'NEEDS_INFO' && <ResubmitForm key={details.id} request={details} />}
      {quote.isLoading && <p>{tr('جارٍ تحميل عرض السعر…', 'Loading quote…')}</p>}
      {quote.isError && <p role="alert">{tr('تعذر تحميل عرض السعر.', 'Could not load quote.')} <button type="button" className="underline" onClick={() => void quote.refetch()}>{tr('إعادة المحاولة', 'Retry')}</button></p>}
      {data && <>

      <section className="pi-card max-w-xl space-y-3 p-6 text-sm">
        <p className="flex justify-between"><span>سعر القطعة</span><b>{formatLs(Number(data.unitPrice))}</b></p>
        <p className="flex justify-between"><span>الكمية</span><b>{data.quantity}</b></p>
        <p className="flex justify-between"><span>الخامة</span><b>{data.material}</b></p>
        {shipping.data && (
          <>
            <p className="flex justify-between"><span>التوصيل</span><b>{formatLs(Number(shipping.data.shippingFee))}</b></p>
            <p className="flex justify-between text-lg"><span>الإجمالي</span><b>{formatLs(Number(shipping.data.total))}</b></p>
          </>
        )}
        {!canDecide && <p>{data.status === 'ACCEPTED' ? 'تم قبول العرض' : 'العرض لم يعد متاحاً'}</p>}
        {data.status === 'ACCEPTED' && <Link to="/orders" className="underline">متابعة الطلب من طلباتي</Link>}
      </section>

      {status === 'QUOTED' && canDecide && !quote.isError && !request.isError && (
        <form onSubmit={submit} className="pi-card mt-5 max-w-xl space-y-3 p-6">
          {FIELDS.map((field) => (
            <label key={field.name} className="block space-y-1 text-sm">
              <span>{field.label}</span>
              <Input
                required
                minLength={field.min}
                value={address[field.name]}
                onChange={(event) => setAddress({ ...address, [field.name]: event.target.value })}
              />
            </label>
          ))}
          {(accept.isError || decline.isError) && (
            <p className="text-sm text-destructive" role="alert">{getErrorText(accept.error ?? decline.error)}</p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={!shipping.data || accept.isPending}>قبول العرض</Button>
            <Button type="button" variant="outline" disabled={decline.isPending} onClick={() => decline.mutate()}>رفض العرض</Button>
          </div>
        </form>
      )}
      </>}
      <RequestChat requestId={details.id} rejected={status === 'REJECTED'} />
      <Button variant="outline" render={<Link to="/orders" />}>{tr('طلباتي', 'My orders')}</Button>
    </Container>
  )
}
