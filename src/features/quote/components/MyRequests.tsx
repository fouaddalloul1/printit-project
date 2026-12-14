import { inboxInterval } from '@/features/realtime/policy'
import { useRealtimeConnected } from '@/features/realtime/session'
import { useAuthStore } from '@/features/auth'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from '@/shared/hooks/useTranslation'
import { Link } from 'react-router'
import { quoteKeys } from '@/features/quote/api/queryKeys'
import { liveQuoteApi } from '@/features/quote/api/quote.live'

/** The signed-in customer's custom requests, each linking to its quote. */
export function MyRequests() {
  const { lang } = useTranslation()
  const ar = lang === 'ar'
  const owner = useAuthStore(s => s.user?.id)
  const connected = useRealtimeConnected(owner)
  const { data, isError, refetch } = useQuery({ queryKey: quoteKeys.requests, queryFn: liveQuoteApi.listRequests, staleTime: 0, enabled: !!owner, refetchInterval: inboxInterval(connected) })
  const labels = { SUBMITTED: ar ? 'مُقدّم' : 'Submitted', UNDER_REVIEW: ar ? 'قيد المراجعة' : 'Under review', NEEDS_INFO: ar ? 'بحاجة لمعلومات' : 'Needs information', REJECTED: ar ? 'مرفوض' : 'Rejected', QUOTED: ar ? 'تم التسعير' : 'Quoted' }
  if (isError && !data) return <section className="pi-card p-5"><p role="alert">{ar ? 'تعذر تحميل الطلبات المخصصة.' : 'Could not load custom requests.'}</p><button className="underline" onClick={() => void refetch()}>{ar ? 'إعادة المحاولة' : 'Retry'}</button></section>
  if (!data?.length) return null

  return (
    <section className="pi-card p-5 sm:p-7">
      <h2 className="text-lg font-bold text-foreground">{ar ? 'طلبات القطع المخصصة' : 'Custom requests'}</h2>
      <ul className="mt-4 space-y-3">
        {data.map((request) => (
          <li key={request.id} className="flex flex-wrap items-center justify-between gap-3 text-sm sm:flex-nowrap">
            <div className="min-w-0 flex-1"><p className="truncate font-medium">{request.title}</p><p className="text-xs text-muted-foreground">{labels[request.status] ?? request.status}</p></div>
            <Link to={`/quote/${request.id}`} className="pi-btn pi-btn-outline btn-effect--sweep shrink-0">
              {ar ? 'عرض التفاصيل' : 'View details'}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
