import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { ImageWithFallback } from '@/shop/shared/components/ui/image-with-fallback'
import { ArrowLeft, Check, Package, ShoppingBag } from 'lucide-react'
import { useCartStore } from '@/features/cart/store/cart.store'
import { useToast } from '@/shop/shared/components/ui/toast'
import { cn } from '@/shop/shared/lib/utils'
import type { Product } from '@/shop/shared/types'
import { useTranslation } from '@/shared/hooks/useTranslation'
import { formatLs } from '../lib/format'
import { quickAddVariant } from '../lib/pricing'
import { FavoriteButton } from '@/features/favorites/FavoriteButton'
import { PartArtwork } from '@/features/products/components/PartArtwork'

/**
 * Library card, exactly as in the design: photo + white tag + round arrow, then category / title / price note.
 * Hovering the card turns the round arrow into a yellow "أضف إلى السلة" pill (touch screens always show the bag icon).
 * The photo and the title are the links to the details page; the pill only adds to the cart.
 */
export function PartCard({ part }: { part: Product }) {
  const href = `/products/${part.id}`
  const navigate = useNavigate()
  const { lang } = useTranslation()
  const ar = lang === 'ar'
  const quickVariant = quickAddVariant(part)
  const needsSelection = part.variants !== undefined && !quickVariant
  const add = useCartStore((state) => state.add)
  const { toast } = useToast()
  const [added, setAdded] = useState(false)
  const timer = useRef<number>(0)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const addToCart = () => {
    if (part.isFallback) {
      toast({ title: 'المتجر غير متاح حالياً', description: 'هاي نماذج للعرض فقط، جرّب بعد قليل.', variant: 'info' })
      return
    }
    // Real catalog: the cart line is the variant the server will sell (id + price).
    const variant = quickVariant
    if (needsSelection) {
      navigate(href)
      return
    }
    const color = variant?.color ?? part.colors?.[0]
    add({
      id: part.id,
      variantId: variant?.id ?? (color ? `${part.id}-${color}` : part.id),
      name: part.name,
      price: variant?.price ?? part.price,
      subtitle: [color, variant?.material ?? part.material, !variant && part.subtitle].filter(Boolean).join(' · '),
      image: part.image,
    })
    toast({ title: 'أُضيفت إلى السلة', description: part.name })
    setAdded(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setAdded(false), 1800)
  }

  return (
    <article className="group">
      <div className="relative aspect-[3/2] overflow-hidden bg-muted">
        <Link to={href} aria-label={part.name} className="block size-full">
          {part.image ? (
            <ImageWithFallback
              src={part.image}
              alt={part.name}
              width={600}
              height={400}
              className="size-full object-cover transition duration-500 group-hover:scale-[1.03]"
              fallback={<Package className="size-14 text-foreground/25" strokeWidth={1} aria-hidden />}
            />
          ) : part.artwork ? (
            <PartArtwork artwork={part.artwork} label={part.name} />
          ) : (
            <span className="flex size-full items-center justify-center">
              <Package className="size-14 text-foreground/25" strokeWidth={1} />
            </span>
          )}
        </Link>

        <FavoriteButton product={part} className="absolute end-3 top-3 z-10 bg-card shadow-sm" />
        {part.tag && (
          <span className="pointer-events-none absolute start-3 top-3 bg-card px-2.5 py-1 text-xs leading-none font-medium text-foreground">
            {part.tag}
          </span>
        )}

        <button
          type="button"
          onClick={addToCart}
          aria-label={needsSelection ? (ar ? `تفاصيل ${part.name}` : `View ${part.name}`) : (ar ? `أضف ${part.name} إلى السلة` : `Add ${part.name} to cart`)}
          className={cn(
            'group/add absolute end-3 bottom-3 z-10 inline-flex h-9 min-w-9 items-center justify-center overflow-hidden rounded-full px-2.5 shadow-sm',
            'transition-[background-color,color,transform] duration-300 ease-out',
            'focus-visible:ring-3 focus-visible:ring-primary/60 focus-visible:outline-none active:scale-95',
            added
              ? 'bg-[#3b1d55] text-white'
              : 'bg-card text-foreground group-hover:bg-primary focus-visible:bg-primary',
          )}
        >
          <span
            className={cn(
              'overflow-hidden text-xs font-bold whitespace-nowrap transition-[max-width,opacity,margin] duration-300 ease-out',
              added
                ? 'me-2 max-w-32 opacity-100'
                : 'max-w-0 opacity-0 group-hover:me-2 group-hover:max-w-32 group-hover:opacity-100 group-focus-visible/add:me-2 group-focus-visible/add:max-w-32 group-focus-visible/add:opacity-100',
            )}
          >
            {added ? (ar ? 'تمت الإضافة' : 'Added') : needsSelection ? (ar ? 'التفاصيل' : 'Details') : (ar ? 'أضف إلى السلة' : 'Add to cart')}
          </span>

          {added ? (
            <Check key="done" className="animate-check size-4 shrink-0" strokeWidth={3} />
          ) : (
            <>
              <ArrowLeft className="size-4 shrink-0 group-hover:hidden group-focus-visible/add:hidden [@media(hover:none)]:hidden" />
              <ShoppingBag className="hidden size-4 shrink-0 group-hover:block group-focus-visible/add:block [@media(hover:none)]:block" />
            </>
          )}
        </button>
      </div>

      {part.categoryLabel && <p className="mt-4 text-xs text-muted-foreground">{part.categoryLabel}</p>}
      <h3 className="mt-1 text-base leading-snug font-bold text-foreground">
        <Link to={href} className="hover:underline focus-visible:underline focus-visible:outline-none">
          {part.name}
        </Link>
      </h3>
      {part.startingPrice !== undefined && !part.isFallback ? (
        <p className="mt-2 text-sm font-bold text-foreground">
          {part.startingPrice === null ? (ar ? 'غير متوفر حالياً' : 'Currently unavailable') : `${ar ? 'يبدأ من' : 'From'} ${formatLs(part.startingPrice, lang)}`}
        </p>
      ) : part.priceNote && <p className="mt-2 text-xs text-muted-foreground">{part.priceNote}</p>}
    </article>
  )
}
