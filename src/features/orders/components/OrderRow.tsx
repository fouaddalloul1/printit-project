import { useTranslation } from '@/shared/hooks/useTranslation'
import { Link } from 'react-router'
import { formatLs } from '@/features/products'
import { cn } from '@/shop/shared/lib/utils'
import type { Order } from '@/shop/shared/types'
import { formatOrderNumber } from '@/features/orders/lib/orderNumber'
import { paymentStateLabel } from '@/features/orders/lib/payment'
import { ORDER_STATUS_META, isClosedOrder } from '@/features/orders/lib/status'

const outline = 'pi-btn pi-btn-outline btn-effect--sweep'
const solid = 'pi-btn pi-btn-solid btn-effect--stingray'

/** One order inside the "current" or "past" card: text on the start side, actions on the opposite edge. */
export function OrderRow({ order, className }: { order: Order; className?: string }) {
  const ar = useTranslation().lang === 'ar'
  const status = ORDER_STATUS_META[order.status]
  const closed = isClosedOrder(order)
  const cancelled = order.status === 'cancelled'

  const title = [order.partName, order.sourceLabel].filter(Boolean).join(' · ')
  const meta = closed
    ? [status.label, !cancelled && formatLs(order.total), order.listSpec].filter(Boolean).join(' · ')
    : order.awaitingPayment
      ? formatLs(order.total)
      : [status.label, `${paymentStateLabel(order)} ${formatLs(order.total)}`].join(' · ')

  return (
    <article className={className}>
      <h3 className="text-[15px] leading-snug font-bold text-foreground sm:text-base">
        {title} · <bdi>{formatOrderNumber(order.id)}</bdi>
      </h3>
      <p className="mt-3 text-xs text-muted-foreground">{meta}</p>
      {!closed && order.listSpec && <p className="mt-1 text-xs text-muted-foreground">{order.listSpec}</p>}

      <div className={cn('mt-4 flex flex-wrap justify-end gap-2')}>
        {closed ? (
          <>
            <Link to="/products" className={outline}>
              {ar ? 'اطلب مرة ثانية' : 'Order again'}
            </Link>
            <Link to={`/track/${order.id}`} className={cancelled ? outline : solid}>
              {ar ? 'عرض التفاصيل' : 'View details'}
            </Link>
          </>
        ) : (
          <Link to={`/track/${order.id}`} className={order.kind === 'custom' ? solid : outline}>
            {ar ? 'عرض التفاصيل' : 'View details'}
          </Link>
        )}
      </div>
    </article>
  )
}
