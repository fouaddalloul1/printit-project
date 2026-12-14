import { describe, expect, it } from 'vitest'
import { buildResubmit, initialDraft, validPhoto } from './resubmit'
import { resubmitCustomRequestFormData } from '@/features/services/api/custom-request.form-data'
import type { CustomRequest } from '@/features/services/types/custom-request.types'

const attachment = (id: string) => ({ id, fileName: `${id}.png`, mimeType: 'image/png' as const, sizeBytes: 1, contentUrl: '/api/v1/custom-requests/x/attachments/x/content' })
const request: CustomRequest = { id: 'r', customerId: 'u', type: 'BROKEN_PART', title: 'Part', description: 'Existing description', quantity: 1, measurements: { widthMm: 10, heightMm: 20 }, status: 'NEEDS_INFO', reviewNote: 'More images', rejectionReason: null, quoteId: null, attachments: [attachment('a'), attachment('b')], createdAt: '', updatedAt: '' }
const photo = new File(['x'], 'new.png', { type: 'image/png' })

describe('custom request resubmission', () => {
  it('appends photos without changing the existing description', () => {
    const payload = buildResubmit(request, { ...initialDraft(request), photos: [photo] })
    expect(payload).toEqual({ status: 'SUBMITTED', photos: [photo] })
    const body = resubmitCustomRequestFormData(payload)
    expect(body.get('status')).toBe('SUBMITTED')
    expect(body.has('description')).toBe(false)
    expect(body.getAll('photos')).toHaveLength(1)
  })
  it('replaces attachments with repeated field names', () => {
    const body = resubmitCustomRequestFormData(buildResubmit(request, { ...initialDraft(request), removeIds: ['a', 'b'], photos: [photo] }))
    expect(body.getAll('removeAttachmentIds')).toEqual(['a', 'b'])
    expect(body.has('removeAttachmentIds[]')).toBe(false)
  })
  it('rejects removing every photo without replacement', () => {
    expect(() => buildResubmit(request, { ...initialDraft(request), removeIds: ['a', 'b'] })).toThrow('COUNT')
  })
  it('rejects more than five photos total', () => {
    expect(() => buildResubmit(request, { ...initialDraft(request), photos: [photo, photo, photo, photo] })).toThrow('COUNT')
  })
  it('replaces measurements without losing unchanged values', () => {
    const draft = initialDraft(request)
    draft.dimensions.heightMm = '25'
    expect(buildResubmit(request, draft).measurements).toEqual({ widthMm: 10, heightMm: 25 })
  })
  it('rejects non-owner attachment ids and invalid request states', () => {
    expect(() => buildResubmit(request, { ...initialDraft(request), removeIds: ['other'] })).toThrow('ATTACHMENTS')
    expect(() => buildResubmit({ ...request, status: 'QUOTED' }, initialDraft(request))).toThrow('STATE')
  })
  it('validates photo size and MIME type', () => {
    expect(validPhoto({ size: 10_485_760, type: 'image/webp' })).toBe(true)
    expect(validPhoto({ size: 10_485_761, type: 'image/webp' })).toBe(false)
    expect(validPhoto({ size: 1, type: 'image/svg+xml' })).toBe(false)
  })
  it('validates changed text, quantity and dimensions', () => {
    expect(() => buildResubmit(request, { ...initialDraft(request), description: 'short' })).toThrow('DESCRIPTION')
    expect(() => buildResubmit(request, { ...initialDraft(request), quantity: '1.5' })).toThrow('QUANTITY')
    const draft = initialDraft(request); draft.dimensions.widthMm = '2001'
    expect(() => buildResubmit(request, draft)).toThrow('MEASUREMENTS')
  })
})
