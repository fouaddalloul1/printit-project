import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { ArrowLeft, Check, Package } from 'lucide-react'
import { Container, PageHeading } from '@/shop/shared/components/layout'
import { Reveal } from '@/shop/shared/components/motion/Reveal'
import { QuantityStepper, selectCartCount, useCartStore } from '@/features/cart'
import { ColorSwatches, PartArtwork, formatLs, useProduct } from '@/features/products'
import { Button } from '@/shop/shared/components/ui/button'
import { ImageWithFallback } from '@/shop/shared/components/ui/image-with-fallback'
import { PageSpinner } from '@/shop/shared/components/ui/spinner'
import { useToast } from '@/shop/shared/components/ui/toast'
import { siteContact } from '@/shop/shared/content/site'
import { quickAddVariant } from '@/features/products/lib/pricing'
import { FavoriteButton } from '@/features/favorites/FavoriteButton'
import { useTranslation } from '@/shared/hooks/useTranslation'
import { cn } from '@/shop/shared/lib/utils'

const DEFAULT_COLORS = ['كحلي', 'أسود', 'رمادي']

/** A different part gets a fresh component (key), so quantity, colour and the "added" state start over. */
export function ProductDetailsPage() {
  const { id } = useParams<{ id: string }>()
  return <ProductDetails key={id} id={id} />
}

function ProductDetails({ id }: { id: string | undefined }) {
  const { lang } = useTranslation()
  const { data: product, isLoading } = useProduct(id)
  const add = useCartStore((state) => state.add)
  const cartCount = useCartStore(selectCartCount)
  const { toast } = useToast()
  const [qty, setQty] = useState(1)
  const [pickedColor, setPickedColor] = useState<string | null>(null)
  const [pickedVariantId, setPickedVariantId] = useState<string | null>(null)
  const [added, setAdded] = useState(false)
  const timer = useRef<number>(0)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  if (isLoading) {
    return (
      <Container className="py-16">
        <PageSpinner />
      </Container>
    )
  }

  if (!product) {
    return (
      <Container className="pt-10 pb-16 sm:pt-14">
        <PageHeading title="القطعة غير موجودة." description="ربما تم حذفها أو أن الرابط غير صحيح." />
        <Button render={<Link to="/products" />}>
          العودة للمكتبة
          <ArrowLeft className="size-4" />
        </Button>
      </Container>
    )
  }

  // Real catalog selections use a variant ID; demo products still use color swatches.
  const variants = product.variants ?? []
  const hasVariants = variants.length > 0
  const isLive = product.variants !== undefined
  const colors = product.colors?.length ? product.colors : hasVariants ? [] : DEFAULT_COLORS
  const demoColor = colors.length ? (pickedColor && colors.includes(pickedColor) ? pickedColor : colors[0]) : ''
  const variant = hasVariants ? (variants.find((item) => item.id === pickedVariantId) ?? quickAddVariant(product) ?? variants.find((item) => item.stock > 0) ?? variants[0]) : undefined
  const color = isLive ? variant?.color ?? '' : demoColor
  const unitPrice = variant?.price ?? product.price
  const soldOut = Boolean(product.isFallback) || (product.variants !== undefined ? !variant || variant.stock < qty : false)
  const noPrice = product.isFallback || (product.variants !== undefined && !variant)
  const shownPrice = (amount: number) => noPrice ? (lang === 'ar' ? 'غير متوفر حالياً' : 'Currently unavailable') : formatLs(amount, lang)
  const tag = product.badge ?? product.tag

  const handleAdd = () => {
    if (soldOut) return
    add(
      {
        id: product.id,
        variantId: variant?.id ?? `${product.id}-${color}`,
        name: product.name,
        price: unitPrice,
        subtitle: [color, variant?.material ?? product.material, !variant && product.subtitle].filter(Boolean).join(' · '),
        image: product.image,
      },
      qty,
    )
    toast({ title: 'أُضيفت إلى السلة', description: [product.name, color].filter(Boolean).join(' · ') })
    setAdded(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setAdded(false), 2200)
  }

  const addLabel = soldOut ? (
    <>{variant && variant.stock > 0 && qty > variant.stock ? (lang === 'ar' ? 'الكمية المطلوبة غير متوفرة' : 'Requested quantity unavailable') : (lang === 'ar' ? 'غير متوفر حالياً' : 'Currently unavailable')}</>
  ) : added ? (
    <>
      <Check key="done" className="animate-check size-4" strokeWidth={3} />
      تمت الإضافة
    </>
  ) : (
    <>
      أضف إلى السلة
      <ArrowLeft className="size-4" />
    </>
  )

  const addButtonClass = (extra?: string) =>
    cn(
      'inline-flex h-12 items-center justify-center gap-3 rounded-[4px] px-6 text-sm font-bold transition-colors duration-300 focus-visible:ring-3 focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:outline-none active:translate-y-px',
      soldOut ? 'cursor-not-allowed bg-muted text-muted-foreground' : added ? 'bg-[#3b1d55] text-[#f2f4fa]' : 'btn-effect--stingray',
      extra,
    )

  return (
    <div>
      <Container className="pt-10 pb-28 sm:pt-14 lg:pb-20">

        <div className="grid items-start gap-8 lg:grid-cols-2 lg:gap-12">
          {/* ───────── Info + buy box (start side) ───────── */}
          <Reveal>
            <div className="space-y-6">
              <header>
                {tag && (
                  <span className="inline-block rounded-[4px] bg-primary px-2.5 py-1.5 text-xs leading-none font-bold text-[#3b1d55]">
                    {tag}
                  </span>
                )}
                <div className="mt-4 flex items-start justify-between gap-3"><h1 className="text-3xl leading-tight font-extrabold text-foreground sm:text-4xl">{product.name}</h1><FavoriteButton product={product} /></div>
                <p className="mt-4 text-sm leading-loose text-foreground">{product.description}</p>
              </header>

              <div>
                <p className="text-3xl font-extrabold text-foreground">{shownPrice(unitPrice)}</p>
                <p className="mt-1.5 text-xs text-foreground" aria-live="polite">
                  {noPrice ? null : qty > 1
                    ? `الإجمالي لـ ${new Intl.NumberFormat('en-US').format(qty)} قطع: ${formatLs(unitPrice * qty, lang)} · التوصيل يُحتسب عند الدفع.`
                    : 'سعر القطعة، والتوصيل يُحتسب عند الدفع.'}
                </p>
              </div>

              {product.specs.length > 0 && (
                <dl className="bp-card space-y-3.5 p-5">
                  {product.specs.slice(0, 4).map((spec) => (
                    <div key={spec.label} className="flex items-center justify-between gap-4 text-sm">
                      <dt className="font-bold text-foreground">{spec.label}</dt>
                      <dd className="text-foreground">{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              )}

              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 gap-y-3">
                {isLive && hasVariants && (
                  <label className="block min-w-0 text-sm font-bold text-foreground">
                    {lang === 'ar' ? 'اختر النسخة' : 'Choose variant'}
                    <select className="mt-2 block h-11 w-full rounded-md border border-border bg-card px-2 text-sm font-normal" value={variant?.id ?? ''} onChange={(event) => { setPickedVariantId(event.target.value); setQty(1); setAdded(false) }}>
                      {variants.map((item) => <option key={item.id} value={item.id}>{[item.material, item.color, formatLs(item.price, lang), item.stock <= 0 ? (lang === 'ar' ? 'غير متوفر' : 'Unavailable') : ''].filter(Boolean).join(' · ')}</option>)}
                    </select>
                  </label>
                )}
                {!isLive && colors.length > 0 && (
                  <div>
                    <p className="mb-2.5 text-sm font-bold text-foreground">
                      اللون: <span className="font-normal text-foreground">{color}</span>
                    </p>
                    <ColorSwatches value={color} options={colors} onChange={setPickedColor} />
                  </div>
                )}
                <div>
                  <p className="mb-2.5 text-sm font-bold text-foreground">الكمية</p>
                  <QuantityStepper value={qty} onChange={setQty} />
                </div>
              </div>

              <div>
                <button type="button" onClick={handleAdd} disabled={soldOut} className={addButtonClass('hidden w-full lg:inline-flex')} aria-live="polite">
                  {addLabel}
                </button>
                {/* Phones get the same action in the sticky bar below, so the primary button is always reachable. */}
                {added && (
                  <Link
                    to="/cart"
                    className="mt-3 hidden items-center gap-2 text-sm font-bold text-foreground underline-offset-4 hover:underline lg:inline-flex"
                  >
                    عرض السلة ({new Intl.NumberFormat('en-US').format(cartCount)})
                    <ArrowLeft className="size-3.5" />
                  </Link>
                )}
                {product.leadTime && (
                  <p className="mt-3 text-xs text-foreground">التصنيع التقديري: {product.leadTime}، ثم مدة التوصيل.</p>
                )}
              </div>

              <section className="bp-note p-5">
                <h2 className="text-[15px] font-extrabold text-primary">غير متأكد من التوافق؟</h2>
                <p className="mt-3 text-sm leading-loose text-[#f2f4fa]">
                  قارن قياسات القطعة الأصلية بمواصفات هذه القطعة قبل الشراء. رقم الموديل وحده لا يكفي لضمان المقاسات.
                </p>
                <a
                  href={`mailto:${siteContact.email}?subject=${encodeURIComponent(`مساعدة في التوافق: ${product.name}`)}`}
                  className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-primary underline-offset-4 hover:underline focus-visible:ring-3 focus-visible:ring-primary/60 focus-visible:outline-none"
                >
                  اطلب مساعدة في التوافق
                  <ArrowLeft className="size-3.5" />
                </a>
              </section>
            </div>
          </Reveal>

          {/* ───────── Photo + quick facts ───────── */}
          <Reveal index={1}>
            <div className="group relative aspect-[5/4] overflow-hidden rounded-[12px] bg-muted">
              {product.image ? (
                <ImageWithFallback
                  src={product.image}
                  alt={product.name}
                  width={800}
                  height={640}
                  loading="eager"
                  className="size-full object-cover transition duration-700 group-hover:scale-[1.04]"
                  fallback={<Package className="size-32 text-foreground" strokeWidth={0.8} aria-hidden />}
                />
              ) : product.artwork ? (
                <PartArtwork artwork={product.artwork} label={product.name} />
              ) : (
                <div className="flex size-full items-center justify-center">
                  <Package className="size-32 text-foreground" strokeWidth={0.8} />
                </div>
              )}
            </div>

            {product.highlights && product.highlights.length > 0 && (
              <dl className="mt-4 grid grid-cols-3 gap-3">
                {product.highlights.slice(0, 3).map((item) => (
                  <div key={item.label} className="bp-card px-4 py-4">
                    <dd className="text-base font-extrabold text-foreground">{item.value}</dd>
                    <dt className="mt-1.5 text-xs text-foreground">{item.label}</dt>
                  </div>
                ))}
              </dl>
            )}
          </Reveal>
        </div>

        {/* ───────── Before you order ───────── */}
        <Reveal className="mt-8">
          <section className="bp-card p-6">
            <h2 className="text-lg font-extrabold text-foreground">قبل أن تطلب</h2>
            <p className="mt-3 text-sm leading-loose text-foreground">
              القطعة بديل مصنّع وليست قطعة أصلية من الشركة. تحقّق من القياسات، ولا تستخدمها في نقاط أمان أو أجزاء تتعرض
              لحرارة أو ضغط مرتفع.
            </p>
          </section>
        </Reveal>
      </Container>

      {/* ───────── Phones: sticky buy bar ───────── */}
      <div className="animate-bar-up fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-border/10 bg-muted p-3 lg:hidden">
        <div className="shrink-0">
          <p className="text-xs text-foreground">السعر</p>
          <p className="text-base font-extrabold text-foreground">{shownPrice(unitPrice * qty)}</p>
        </div>
        <button type="button" onClick={handleAdd} disabled={soldOut} className={addButtonClass('flex-1')}>
          {addLabel}
        </button>
      </div>
    </div>
  )
}
