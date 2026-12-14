import { z } from 'zod'
import { validateOrderImage } from './order-image-selection'
import {
  ACCEPTED_PHOTO_TYPES,
  MAX_PHOTOS,
  MAX_PHOTO_SIZE_BYTES,
  MAX_PHOTO_SIZE_MB,
} from '@/shared/config/photo-limits'

export { validateOrderImage } from './order-image-selection'
export type { ImageRejection } from './order-image-selection'

/** The visible copy and every validation path read the same shared upload limits. */
export const ORDER_IMAGE_RULES = {
  maxFileSizeMb: MAX_PHOTO_SIZE_MB,
  maxFileSizeBytes: MAX_PHOTO_SIZE_BYTES,
  minImages: 1,
  maxImages: MAX_PHOTOS,
  acceptedMimeTypes: ACCEPTED_PHOTO_TYPES,
  acceptAttribute: ACCEPTED_PHOTO_TYPES.join(','),
} as const

export const orderImagesSchema = z.object({
  images: z
    .array(
      z
        .custom<File>((value) => value instanceof File)
        .refine((file) => validateOrderImage(file) === null, {
          error: `الصورة غير صالحة. المسموح JPG أو PNG أو WebP حتى ${MAX_PHOTO_SIZE_MB} ميجابايت.`,
        }),
    )
    .min(1, 'أضف صورة واحدة على الأقل للمتابعة.')
    .max(MAX_PHOTOS, `يمكنك رفع ${MAX_PHOTOS} صور كحد أقصى.`),
})
