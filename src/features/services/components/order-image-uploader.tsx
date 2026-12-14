import { useId, useRef, useState, type DragEvent } from 'react'
import { cn } from '@/shared/lib/utils'
import uploadIcon from '../assets/icon-upload-images.svg'
import { ORDER_IMAGES_COPY as COPY } from '../constants/order-images'
import { ORDER_IMAGE_RULES } from '../schemas/order-images.schema'
import { photoSignature, selectOrderImages } from '../schemas/order-image-selection'
import { OrderImagePreview } from './order-image-preview'

interface OrderImageUploaderProps {
  files: File[]
  onChange: (files: File[]) => void
  /** Validation error owned by the parent (e.g. "add at least one image"). */
  error?: string | null
  /** Number of existing server attachments not marked for removal. */
  retainedCount?: number
  /** Defaults to the original creation limit; resubmission allows the contract limit. */
  maxFileSizeBytes?: number
  disabled?: boolean
  lang?: 'ar' | 'en'
}

/** Drag & drop / picker dropzone (white, 298px, 15px radius) with previews below it. */
export function OrderImageUploader({ files, onChange, error, retainedCount, maxFileSizeBytes = ORDER_IMAGE_RULES.maxFileSizeBytes, disabled = false, lang = 'ar' }: OrderImageUploaderProps) {
  const errorId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [rejection, setRejection] = useState<string | null>(null)
  const visibleError = rejection ?? error

  const ar = lang === 'ar'
  const tr = (arabic: string, english: string) => ar ? arabic : english
  const maxFileSizeMb = maxFileSizeBytes / (1024 * 1024)
  const full = (retainedCount ?? 0) + files.length >= ORDER_IMAGE_RULES.maxImages
  const uploadDisabled = disabled || (full && retainedCount !== undefined)

  function addFiles(selected: File[]) {
    if (uploadDisabled) return
    const result = selectOrderImages(files, selected, retainedCount ?? 0, maxFileSizeBytes)
    const rejected = result.rejections[0]
    const { maxImages } = ORDER_IMAGE_RULES
    const name = rejected?.file.name ?? ''
    const messages = {
      type: tr(`«${name}» غير مدعوم، المسموح JPG أو PNG أو WebP فقط.`, `“${name}” is unsupported. Use JPG, PNG or WebP.`),
      empty: tr(`«${name}» فارغ.`, `“${name}” is empty.`),
      size: tr(`«${name}» أكبر من ${maxFileSizeMb} ميغابايت.`, `“${name}” exceeds ${maxFileSizeMb} MB.`),
      duplicate: tr(`«${name}» مضافة مسبقًا.`, `“${name}” is already added.`),
      capacity: tr(retainedCount === undefined ? `يمكنك رفع ${maxImages} صور كحد أقصى.` : `يمكنك رفع ${maxImages} صور إجمالاً.`, `Keep at most ${maxImages} images in total.`),
    }
    setRejection(rejected ? messages[rejected.reason] : null)
    if (result.files.length !== files.length) onChange(result.files)
  }

  function setDragState(event: DragEvent<HTMLElement>, value: boolean) {
    event.preventDefault()
    setDragging(!uploadDisabled && value)
  }

  return (
    <div className="space-y-5" onDragOver={event => event.preventDefault()} onDrop={event => event.preventDefault()}>
      <input
        ref={inputRef}
        type="file"
        accept={ORDER_IMAGE_RULES.acceptAttribute}
        multiple
        disabled={uploadDisabled}
        className="hidden"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const selected = Array.from(event.target.files ?? [])
          event.target.value = ''
          addFiles(selected)
        }}
      />

      <button
        type="button"
        aria-label={tr(COPY.dropzoneLabel, 'Upload part images')}
        aria-disabled={uploadDisabled}
        aria-describedby={visibleError ? errorId : undefined}
        onClick={() => { if (!uploadDisabled) inputRef.current?.click() }}
        onDragEnter={(event) => setDragState(event, true)}
        onDragOver={(event) => setDragState(event, true)}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false)
        }}
        onDrop={(event) => {
          setDragState(event, false)
          addFiles(Array.from(event.dataTransfer.files))
        }}
        className={cn(
          'flex min-h-[298px] w-full cursor-pointer flex-col items-center justify-center gap-4 rounded-[15px] bg-card p-[10px] text-center text-foreground outline-none transition-shadow',
          'focus-visible:ring-2 focus-visible:ring-ring',
          dragging && !uploadDisabled && 'ring-2 ring-highlight',
          uploadDisabled && 'cursor-not-allowed opacity-60',
          visibleError && 'ring-2 ring-destructive',
        )}
      >
        <img src={uploadIcon} width={99} height={99} alt="" aria-hidden="true" />
        <span className="text-xl leading-[1.45] font-bold sm:text-[27px]">{full && uploadDisabled ? tr('تم بلوغ الحد الأقصى للصور', 'Image limit reached') : tr(COPY.dropzoneTitle, 'Drag images here or click to select')}</span>
        <span className="max-w-full text-base leading-[1.45] font-medium sm:text-[19px]">
          {tr(maxFileSizeBytes === ORDER_IMAGE_RULES.maxFileSizeBytes ? COPY.dropzoneHint : `صوّر من الأمام والجانب والأعلى، بإضاءة واضحة، مع مسطرة جنب القطعة. حتى ${ORDER_IMAGE_RULES.maxImages} صور إجمالاً، ${maxFileSizeMb} MB لكل صورة.`, `Use clear front, side and top photos with a ruler. Up to ${ORDER_IMAGE_RULES.maxImages} images in total, ${maxFileSizeMb} MB each.`)}
        </span>
      </button>

      {visibleError && (
        <p id={errorId} role="alert" className="text-sm font-medium text-destructive">
          {visibleError}
        </p>
      )}

      {files.length > 0 && (
        <ul aria-label={tr(COPY.imagesListLabel, 'Uploaded images')} className="flex flex-wrap gap-5">
          {files.map((file, index) => (
            <OrderImagePreview
              key={photoSignature(file)}
              lang={lang}
              disabled={disabled}
              file={file}
              number={index + 1}
              onRemove={() => {
                if (disabled) return
                setRejection(null)
                onChange(files.filter((_, i) => i !== index))
              }}
            />
          ))}
        </ul>
      )}
    </div>
  )
}
