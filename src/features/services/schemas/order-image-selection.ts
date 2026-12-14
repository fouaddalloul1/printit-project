import { ACCEPTED_PHOTO_TYPES, MAX_PHOTOS, MAX_PHOTO_SIZE_BYTES } from '@/shared/config/photo-limits'

export type ImageRejection = 'type' | 'size' | 'empty'

export function validateOrderImage(file: File, maxFileSizeBytes = MAX_PHOTO_SIZE_BYTES): ImageRejection | null {
  if (!(ACCEPTED_PHOTO_TYPES as readonly string[]).includes(file.type)) return 'type'
  if (file.size === 0) return 'empty'
  if (file.size > maxFileSizeBytes) return 'size'
  return null
}

export const photoSignature = (file: File) => `${file.name}:${file.size}:${file.lastModified}`

export type UploadRejection = { file: File; reason: ImageRejection | 'duplicate' | 'capacity' }

/** Existing server attachments consume slots, but are never added to the File[] payload. */
export function selectOrderImages(files: File[], selected: File[], retainedCount = 0, maxFileSizeBytes = MAX_PHOTO_SIZE_BYTES) {
  const next = [...files]
  const known = new Set(next.map(photoSignature))
  const rejections: UploadRejection[] = []
  for (const file of selected) {
    const reason = validateOrderImage(file, maxFileSizeBytes)
      ?? (known.has(photoSignature(file)) ? 'duplicate' : null)
      ?? (retainedCount + next.length >= MAX_PHOTOS ? 'capacity' : null)
    if (reason) rejections.push({ file, reason })
    else {
      next.push(file)
      known.add(photoSignature(file))
    }
  }
  return { files: next, rejections }
}
