import type { Measurements, CustomRequest, ResubmitCustomRequestInput } from '@/features/services/types/custom-request.types'

export const measurementKeys = ['lengthMm', 'widthMm', 'heightMm', 'thicknessMm', 'holeDiameterMm'] as const
export type MeasurementKey = typeof measurementKeys[number]
export type ResubmitDraft = { title: string; description: string; quantity: string; dimensions: Record<MeasurementKey, string>; notes: string; photos: File[]; removeIds: string[] }
export const MAX_RESUBMIT_BYTES = 10_485_760
export const validPhoto = (file: Pick<File, 'type' | 'size'>) => ['image/jpeg', 'image/png', 'image/webp'].includes(file.type) && file.size > 0 && file.size <= MAX_RESUBMIT_BYTES

export function initialDraft(request: CustomRequest): ResubmitDraft {
  const dimensions = Object.fromEntries(measurementKeys.map(key => [key, String(request.measurements?.[key] ?? '')])) as ResubmitDraft['dimensions']
  return { title: request.title, description: request.description, quantity: String(request.quantity), dimensions, notes: request.measurements?.notes ?? '', photos: [], removeIds: [] }
}

/** Validate the final image count and send only changed fields. Omitted fields remain unchanged. */
export function buildResubmit(request: CustomRequest, draft: ResubmitDraft): ResubmitCustomRequestInput {
  if (request.status !== 'NEEDS_INFO') throw new Error('STATE')
  const title = draft.title.trim(), description = draft.description.trim(), quantity = Number(draft.quantity)
  const initial = initialDraft(request)
  const out: ResubmitCustomRequestInput = { status: 'SUBMITTED' }
  if (draft.title !== initial.title) {
    if (title.length < 3 || title.length > 180) throw new Error('TITLE')
    out.title = title
  }
  if (draft.description !== initial.description) {
    if (description.length < 15 || description.length > 5000) throw new Error('DESCRIPTION')
    out.description = description
  }
  if (draft.quantity !== initial.quantity) {
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) throw new Error('QUANTITY')
    out.quantity = quantity
  }
  const removed = [...new Set(draft.removeIds)]
  if (removed.some(id => !request.attachments.some(a => a.id === id))) throw new Error('ATTACHMENTS')
  const count = request.attachments.length - removed.length + draft.photos.length
  if (count < 1 || count > 5) throw new Error('COUNT')
  if (!draft.photos.every(validPhoto)) throw new Error('PHOTO')
  if (removed.length) out.removeAttachmentIds = removed
  if (draft.photos.length) out.photos = draft.photos
  if (measurementKeys.some(key => draft.dimensions[key] !== initial.dimensions[key]) || draft.notes !== initial.notes) {
    const measurements: Measurements = {}
    for (const key of measurementKeys) {
      const raw = draft.dimensions[key].trim()
      if (!raw) continue
      const n = Number(raw)
      if (!Number.isFinite(n) || n <= 0 || n > 2000) throw new Error('MEASUREMENTS')
      measurements[key] = n
    }
    if (draft.notes.trim().length > 1000) throw new Error('NOTES')
    if (draft.notes.trim()) measurements.notes = draft.notes.trim()
    out.measurements = measurements
  }
  return out
}
