import { apiClient } from '@/shared/lib/axios'
import { getApiErrorStatus } from '@/shared/lib/apiError'
import { photoFiles } from '@/features/quote/lib/photoFiles'
import type { QuoteDraft } from '@/features/quote/types'

import type { CustomRequest } from '@/features/services/types/custom-request.types'
export type { CustomRequest } from '@/features/services/types/custom-request.types'

export interface LiveQuote {
  id: string
  quantity: number
  material: string
  unitPrice: string
  total: string
  estimatedProductionDays: number
  notes: string | null
  status: 'SENT' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED'
  expiresAt: string
}

export interface ShippingPreview {
  subtotal: string
  shippingFee: string
  total: string
}

export interface ShippingAddress {
  recipientName: string
  phone: string
  city: string
  details: string
}

export async function createCustomRequest(draft: QuoteDraft) {
  const files = draft.photos.map((name) => photoFiles.get(name))
  if (files.length === 0 || files.some((file) => !file)) {
    throw new Error('أعد اختيار صور القطعة من الخطوة الأولى')
  }

  const scale = draft.measurements.unit === 'سم' ? 10 : 1
  const { width, height, depth } = draft.measurements
  const measurements = Object.fromEntries(
    Object.entries({ widthMm: width, heightMm: height, lengthMm: depth })
      .map(([key, value]) => [key, Number(value) * scale])
      .filter(([, value]) => Number(value) > 0),
  )

  if (Object.values(measurements).some((value) => Number(value) > 2000)) {
    throw new Error('القياسات يجب ألا تتجاوز 2000 مم')
  }

  const form = new FormData()
  form.append('type', 'BROKEN_PART')
  form.append('title', draft.usage.trim().slice(0, 180))
  form.append(
    'description',
    [
      `الاستخدام: ${draft.usage}`,
      draft.notes && `ملاحظات: ${draft.notes}`,
      `الجهاز: ${draft.brand} ${draft.model}`,
      `التواصل: ${draft.name} - ${draft.phone}`,
    ]
      .filter(Boolean)
      .join('\n'),
  )
  form.append('quantity', '1')
  form.append('measurementsJson', JSON.stringify(measurements))
  files.forEach((file) => form.append('photos', file!))

  try {
    const { data } = await apiClient.post<CustomRequest>('/custom-requests', form, { timeout: 60_000 })
    photoFiles.clear()
    return data
  } catch (error) {
    if (getApiErrorStatus(error) === 401) throw new Error('سجّل الدخول أولاً ثم أرسل الطلب', { cause: error })
    throw error
  }
}

export const liveQuoteApi = {
  listRequests: async () =>
    (await apiClient.get<{ data: CustomRequest[] }>('/custom-requests', { params: { limit: 100 } }))
      .data.data,
  getRequest: async (id: string) => (await apiClient.get<CustomRequest>(`/custom-requests/${id}`)).data,
  getQuote: async (id: string) => (await apiClient.get<LiveQuote>(`/quotes/${id}`)).data,
  previewShipping: async (id: string) =>
    (await apiClient.get<ShippingPreview>(`/quotes/${id}/shipping-preview`)).data,
  accept: async (id: string, shippingAddress: ShippingAddress, expectedShippingFee: string) =>
    (
      await apiClient.patch<{ order: { id: string } }>(`/quotes/${id}`, {
        status: 'ACCEPTED',
        shippingAddress,
        expectedShippingFee,
      })
    ).data.order,
  decline: async (id: string) => {
    await apiClient.patch(`/quotes/${id}`, { status: 'DECLINED' })
  },
}
