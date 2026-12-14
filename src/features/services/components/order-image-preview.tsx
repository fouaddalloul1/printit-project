import { useFilePreviewUrl } from '../hooks/use-file-preview-url'

/** One uploaded image with its remove action. */
export function OrderImagePreview({
  file,
  number,
  onRemove,
  lang = 'ar',
  disabled = false,
}: {
  file: File
  number: number
  onRemove: () => void
  lang?: 'ar' | 'en'
  disabled?: boolean
}) {
  const url = useFilePreviewUrl(file)
  return (
    <li className="flex w-28 flex-col gap-3">
      <img
        src={url ?? undefined}
        alt={lang === 'ar' ? `صورة القطعة ${number}` : `Part image ${number}`}
        width={112}
        height={96}
        loading="lazy"
        decoding="async"
        className="h-24 w-28 rounded-sm bg-card object-cover"
      />
      <button
        type="button"
        onClick={onRemove}
        disabled={disabled}
        className="cursor-pointer text-center text-sm text-foreground underline outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {lang === 'ar' ? `إزالة الصورة ${number}` : `Remove image ${number}`}
      </button>
    </li>
  )
}
