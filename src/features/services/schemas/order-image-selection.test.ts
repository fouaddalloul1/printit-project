import { describe, expect, it } from 'vitest'
import { selectOrderImages } from './order-image-selection'
import { MAX_PHOTO_SIZE_BYTES } from '@/shared/config/photo-limits'
import { MAX_RESUBMIT_BYTES } from '@/features/quote/lib/resubmit'

const photo = (name: string, type = 'image/png', size = 1) => new File([new Uint8Array(size)], name, { type, lastModified: 1 })

describe('shared photo selection', () => {
  it('keeps the original five-image creation capacity', () => {
    const selected = Array.from({ length: 6 }, (_, i) => photo(`${i}.png`))
    const result = selectOrderImages([], selected)
    expect(result.files).toEqual(selected.slice(0, 5))
    expect(result.rejections.map(r => r.reason)).toEqual(['capacity'])
  })
  it('counts retained attachments and allows a replacement after removal', () => {
    const added = photo('new.png')
    expect(selectOrderImages([], [added], 5).files).toEqual([])
    expect(selectOrderImages([], [added], 4).files).toEqual([added])
  })
  it('counts existing draft files and accepts only remaining slots', () => {
    const existing = photo('existing.png'), a = photo('a.png'), b = photo('b.png')
    const result = selectOrderImages([existing], [a, b], 3)
    expect(result.files).toEqual([existing, a])
    expect(result.rejections.map(r => r.reason)).toEqual(['capacity'])
  })
  it('rejects duplicate, invalid and empty files while retaining valid selections', () => {
    const existing = photo('existing.png'), added = photo('new.png')
    const result = selectOrderImages([existing], [existing, photo('a.gif', 'image/gif'), photo('empty.png', 'image/png', 0), added], 2)
    expect(result.files).toEqual([existing, added])
    expect(result.rejections.map(r => r.reason)).toEqual(['duplicate', 'type', 'empty'])
  })
  it('preserves the original 5 MiB limit and the resubmission 10 MiB limit', () => {
    const large = photo('large.png', 'image/png', MAX_PHOTO_SIZE_BYTES + 1)
    const exact = photo('exact.png', 'image/png', MAX_RESUBMIT_BYTES)
    const oversized = photo('oversized.png', 'image/png', MAX_RESUBMIT_BYTES + 1)
    expect(selectOrderImages([], [large]).rejections[0]?.reason).toBe('size')
    const result = selectOrderImages([], [large, exact, oversized], 0, MAX_RESUBMIT_BYTES)
    expect(result.files).toEqual([large, exact])
    expect(result.rejections[0]?.reason).toBe('size')
  })
})
