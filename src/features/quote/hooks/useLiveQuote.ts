import { inboxInterval } from '@/features/realtime/policy'
import { useAuthStore } from '@/features/auth'
import { useRealtimeConnected } from '@/features/realtime/session'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { liveOrdersApi } from '@/features/orders/api/orders.live'
import { quoteKeys } from '@/features/quote/api/queryKeys'
import { liveQuoteApi, type ShippingAddress } from '@/features/quote/api/quote.live'

/** The request, its quote, the shipping preview and the accept / decline actions (real backend). */
export function useLiveQuote(id: string, address: ShippingAddress) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const owner = useAuthStore(s => s.user?.id)
  const connected = useRealtimeConnected(owner)

  const request = useQuery({ queryKey: quoteKeys.request(id), queryFn: () => liveQuoteApi.getRequest(id), staleTime: 0, refetchInterval: inboxInterval(connected) })
  const quoteId = request.data?.quoteId
  const quote = useQuery({
    queryKey: quoteKeys.liveQuote(quoteId),
    queryFn: () => liveQuoteApi.getQuote(quoteId!),
    enabled: Boolean(quoteId),
    refetchInterval: inboxInterval(connected),
  })
  const canDecide = quote.data?.status === 'SENT'
  const shipping = useQuery({
    queryKey: quoteKeys.shipping(quoteId),
    queryFn: () => liveQuoteApi.previewShipping(quoteId!),
    enabled: Boolean(quoteId) && canDecide,
  })

  const accept = useMutation({
    mutationFn: async () => {
      const order = await liveQuoteApi.accept(quoteId!, address, shipping.data!.shippingFee)
      // If the test payment fails, the tracking page offers to pay again.
      await liveOrdersApi.pay(order.id).catch(() => undefined)
      return order
    },
    onSuccess: (order) => navigate(`/track/${order.id}`),
    onError: () => shipping.refetch(),
  })
  const decline = useMutation({
    mutationFn: () => liveQuoteApi.decline(quoteId!),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: quoteKeys.request(id) }),
        queryClient.invalidateQueries({ queryKey: quoteKeys.liveQuote(quoteId) }),
        queryClient.invalidateQueries({ queryKey: quoteKeys.requests }),
      ]),
  })

  return { request, quoteId, quote, canDecide, shipping, accept, decline }
}
