import { useState } from 'react'
import { useRealtimeConnected } from '@/features/realtime/session'
import { useNavigate } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import { quoteKeys } from '@/features/quote/api/queryKeys'
import { orderKeys } from '@/features/orders/api/queryKeys'
import type { AppNotification } from '../types/notification.types'
import { Bell, CreditCard, FileText, Package, Truck, X } from 'lucide-react'
import { useAuthStore } from '@/features/auth'
import { useTranslation } from '@/shared/hooks/useTranslation'
import { cn } from '@/shared/lib/utils'
import { formatOrderNumber } from '@/features/orders/lib/orderNumber'
import { notificationKind, notificationTarget } from '../lib/target'
import { useNotifications } from '../hooks/useNotifications'

function timeAgo(value: string, lang: string) {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60_000))
  if (lang === 'ar') {
    if (minutes < 1) return 'الآن'
    if (minutes < 60) return `منذ ${minutes} دقيقة`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `منذ ${hours} ساعة`
    return `منذ ${Math.floor(hours / 24)} يوم`
  }
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

export function NotificationsBell() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const user = useAuthStore((state) => state.user)
  const { lang } = useTranslation()
  const connected = useRealtimeConnected(user?.id)
  const isArabic = lang === 'ar'
  const [open, setOpen] = useState(false)
  const [page, setPage] = useState(1)
  const { list, unread, markRead, markAllRead } = useNotifications(Boolean(user), page)
  if (!user) return null

  const notifications = list.data?.data ?? []
  const count = unread.data ?? 0
  const totalPages = Math.max(page, Math.ceil((list.data?.pagination.total ?? 0) / 20))
  const labels = isArabic
    ? { title: 'الإشعارات', all: 'قراءة الكل', empty: 'لا توجد إشعارات حالياً', loading: 'جارٍ تحميل الإشعارات...', error: 'تعذر تحميل الإشعارات', order: 'طلب', close: 'إغلاق الإشعارات' }
    : { title: 'Notifications', all: 'Mark all read', empty: 'You are all caught up', loading: 'Loading notifications...', error: 'Could not load notifications', order: 'Order', close: 'Close notifications' }

  function openNotification(item: AppNotification) {
    if (!user || useAuthStore.getState().user?.id !== user.id) return
    if (!item.readAt) markRead.mutate(item.id)
    const target = notificationTarget(item)
    if (!target) return
    // Refresh only the resource being opened, including when already on that page.
    if (target.startsWith('/quote/') && item.customRequestId) {
      void queryClient.invalidateQueries({ queryKey: quoteKeys.request(item.customRequestId) })
      if (item.quoteId) {
        void queryClient.invalidateQueries({ queryKey: quoteKeys.liveQuote(item.quoteId) })
        void queryClient.invalidateQueries({ queryKey: quoteKeys.shipping(item.quoteId) })
      }
    } else if (target.startsWith('/track/') && item.orderId) {
      void queryClient.invalidateQueries({ queryKey: orderKeys.detail(item.orderId) })
      void queryClient.invalidateQueries({ queryKey: orderKeys.tracking(item.orderId) })
    } else if (target === '/orders') {
      void queryClient.invalidateQueries({ queryKey: orderKeys.all })
      void queryClient.invalidateQueries({ queryKey: quoteKeys.requests })
    }
    setOpen(false)
    navigate(target)
  }

  return (
    <div className="shrink-0 lg:relative">
      <button
        type="button"
        aria-label={labels.title}
        aria-expanded={open}
        onClick={() => { if (!open) setPage(1); setOpen(value => !value) }}
        className="relative inline-flex size-11 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Bell className="size-5" />
        {count > 0 && (
          <span className="absolute -end-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-none text-primary-foreground">
            {count > 99 ? '99+' : count}
          </span>
        )}
      </button>

      {open && (
        <>
          <button aria-label={labels.close} className="fixed inset-0 z-40 cursor-default" onClick={() => setOpen(false)} />
          <section dir={isArabic ? 'rtl' : 'ltr'} aria-label={labels.title} className="absolute end-4 top-full z-50 w-[min(calc(100vw-2rem),390px)] lg:end-0 lg:top-[calc(100%+12px)] overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-4 py-4">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold">{labels.title}</h2>
                {count > 0 && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-bold text-primary">{count}</span>}
              </div>
              <div className="flex items-center gap-2">
                {count > 0 && (
                  <button type="button" disabled={markAllRead.isPending} onClick={() => markAllRead.mutate()} className="text-xs font-semibold text-primary transition-colors hover:text-primary/80 disabled:opacity-50">
                    {labels.all}
                  </button>
                )}
                <button type="button" aria-label={labels.close} onClick={() => setOpen(false)} className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted">
                  <X className="size-4" />
                </button>
              </div>
            </div>

            <div className="max-h-[min(65vh,440px)] overflow-y-auto p-2">
              {list.isPending ? (
                <p className="px-4 py-10 text-center text-sm text-muted-foreground">{labels.loading}</p>
              ) : list.isError ? (
                <p className="px-4 py-10 text-center text-sm text-destructive">{labels.error}</p>
              ) : notifications.length === 0 ? (
                <div className="flex flex-col items-center gap-3 px-4 py-10 text-center text-muted-foreground">
                  <span className="flex size-12 items-center justify-center rounded-2xl bg-muted"><Bell className="size-5" /></span>
                  <p className="text-sm">{labels.empty}</p>
                </div>
              ) : notifications.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openNotification(item)}
                  className={cn(
                    'mb-1 flex w-full items-start gap-3 rounded-xl p-3 text-start transition-colors hover:bg-muted/80',
                    !item.readAt ? 'bg-primary/[0.07]' : 'bg-transparent',
                  )}
                >
                  <span className="mt-0.5 flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    {notificationKind(item.type) === 'payment' ? <CreditCard className="size-5" /> : (notificationKind(item.type) === 'request' || notificationKind(item.type) === 'quote' || (notificationKind(item.type) === 'generic' && (item.customRequestId || item.quoteId))) ? <FileText className="size-5" /> : item.message.toLowerCase().includes('شحن') || item.message.toLowerCase().includes('deliver') ? <Truck className="size-5" /> : <Package className="size-5" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-start justify-between gap-2">
                      <span className="text-sm font-bold text-foreground">{item.title}</span>
                      {!item.readAt && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />}
                    </span>
                    <span className="mt-1 block text-xs leading-5 text-muted-foreground">{item.message}</span>
                    <span className="mt-1.5 flex items-center gap-2 text-[11px] text-muted-foreground">
                      <span>{timeAgo(item.createdAt, lang)}</span>
                      {item.orderId && <><span aria-hidden="true">·</span><span>{labels.order} {formatOrderNumber(item.orderId)}</span></>}
                      {notificationKind(item.type) === 'request' && <span>{isArabic ? 'طلب مخصص' : 'Custom request'}</span>}
                      {notificationKind(item.type) === 'quote' && <span>{isArabic ? 'عرض سعر' : 'Quote'}</span>}
                      {notificationKind(item.type) === 'payment' && <span>{isArabic ? 'دفع تجريبي' : 'Mock payment'}</span>}
                    </span>
                  </span>
                </button>
              ))}
            </div>
            {(page > 1 || totalPages > 1) && (
              <div className="flex items-center justify-between border-t border-border px-4 py-2 text-xs">
                <button type="button" className="text-primary disabled:opacity-50" disabled={page === 1} onClick={() => setPage(p => p - 1)}>{isArabic ? 'السابق' : 'Previous'}</button>
                <span>{page} / {totalPages}</span>
                <button type="button" className="text-primary disabled:opacity-50" disabled={list.isPending || page >= totalPages} onClick={() => setPage(p => p + 1)}>{isArabic ? 'التالي' : 'Next'}</button>
              </div>
            )}
            {(markRead.isError || markAllRead.isError || unread.isError) && (
              <p role="alert" className="px-4 py-2 text-xs text-destructive">{isArabic ? 'تعذر تحديث حالة الإشعارات.' : 'Could not update notification status.'}</p>
            )}
            <div className="border-t border-border px-4 py-2.5 text-center text-[11px] text-muted-foreground">
              {connected ? (isArabic ? 'تحديث لحظي مع مزامنة دورية' : 'Live updates with periodic sync') : (isArabic ? 'يتم تحديث الإشعارات تلقائياً كل 45 ثانية' : 'Notifications refresh every 45 seconds')}
            </div>
          </section>
        </>
      )}
    </div>
  )
}
