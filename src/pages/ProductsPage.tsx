import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { listCategories } from '@/features/products/api/products.live'
import { useSearchParams } from 'react-router'
import { PackageSearch } from 'lucide-react'
import { env } from '@/shared/lib/env'
import { getErrorText } from '@/api/errors'
import { Container } from '@/shop/shared/components/layout'
import { Reveal } from '@/shop/shared/components/motion/Reveal'
import { EmptyState } from '@/shop/shared/components/ui/empty-state'
import { Pagination } from '@/shop/shared/components/ui/pagination'
import { Skeleton } from '@/shop/shared/components/ui/skeleton'
import {
  PartCard,
  PartsToolbar,
  partsCountLabel,
  useParts,
  PART_KINDS,
  PARTS_PAGE_SIZE,
  type PartSort,
} from '@/features/products'
import type { PartKind } from '@/shop/shared/types'

export function ProductsPage() {
  const [search, setSearch] = useState('')
  // The category lives in the URL, so footer / home links (/products?kind=gifts) and the select stay in sync.
  const [searchParams, setSearchParams] = useSearchParams()
  const kindParam = searchParams.get('kind')
  const kind: PartKind | '' = PART_KINDS.some((item) => item.value === kindParam) ? (kindParam as PartKind) : ''
  const categories = useQuery({ queryKey: ['catalog-categories'], queryFn: listCategories, enabled: !env.useMockApi, staleTime: 60_000 })
  const categoryId = !env.useMockApi ? searchParams.get('categoryId') ?? '' : ''
  const categoryOptions = env.useMockApi ? PART_KINDS : [
    ...(kind && !categoryId ? PART_KINDS.filter((item) => item.value === kind) : []),
    ...(categories.data ?? []).map((item) => ({ value: item.id, label: item.name ?? item.slug ?? item.id })),
  ]
  // The page number lives in the URL too: refresh, back button and shared links keep the place.
  const page = Math.max(1, Number.parseInt(searchParams.get('page') ?? '1', 10) || 1)
  const updateParams = (next: { kind?: string; categoryId?: string; page?: number }) => {
    const params = new URLSearchParams(searchParams)
    if (next.kind !== undefined) {
      if (next.kind) params.set('kind', next.kind)
      else params.delete('kind')
    }
    if (next.categoryId !== undefined) {
      if (next.categoryId) params.set('categoryId', next.categoryId)
      else params.delete('categoryId')
    }
    if (next.page !== undefined) {
      if (next.page > 1) params.set('page', String(next.page))
      else params.delete('page')
    }
    setSearchParams(params, { replace: true })
  }
  const setKind = (value: string) => updateParams(env.useMockApi ? { kind: value, page: 1 } : { kind: '', categoryId: value, page: 1 })
  const setPage = (value: number) => {
    updateParams({ page: value })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const [sort, setSort] = useState<PartSort>('recommended')

  const { data, isLoading, isError, error, refetch, isPlaceholderData } = useParts({
    search,
    kinds: kind && !categoryId ? [kind] : [],
    categoryId: categoryId || undefined,
    page,
    limit: PARTS_PAGE_SIZE,
  })

  const items = useMemo(() => data?.items ?? [], [data])
  const total = data?.total ?? 0
  const pageCount = Math.max(1, Math.ceil(total / (data?.pageSize ?? PARTS_PAGE_SIZE)))

  const isShowingFallback = items.some((part) => part.isFallback)

  // Sorting by name orders the cards of the current page; the default keeps the server order.
  const parts = useMemo(
    () => (sort === 'name' ? [...items].sort((a, b) => a.name.localeCompare(b.name, 'ar')) : items),
    [items, sort],
  )

  return (
    <div>
      <Container className="pt-10 pb-16 sm:pt-14 sm:pb-20">
        <p className="text-xs text-muted-foreground">مكتبة Print It</p>
        <h1 className="mt-3 text-4xl font-extrabold leading-tight text-foreground sm:text-5xl">قطع جاهزة لأفكارك.</h1>
        {env.useMockApi && (
          <p className="mt-6 border-s-4 border-primary ps-3 text-xs leading-relaxed text-foreground">
            مجموعة عرض توضيحية، وليست متوفرة فعلياً. الأسعار والتوافر يُحدَّدان بعد مراجعة الطلب.
          </p>
        )}

        {isShowingFallback && (
          <div
            role="status"
            className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-s-4 border-primary ps-3 text-xs leading-relaxed text-foreground"
          >
            <p>تعذّر الاتصال بالمتجر حالياً، فعم نعرض نماذج توضيحية. الأسعار والإضافة للسلة بترجع أول ما يرجع الاتصال.</p>
            <button type="button" className="font-bold underline underline-offset-4" onClick={() => void refetch()}>
              إعادة المحاولة
            </button>
          </div>
        )}

        <div className="mt-8">
          <PartsToolbar
            search={search}
            onSearchChange={(value) => {
              setSearch(value)
              if (page !== 1) updateParams({ page: 1 })
            }}
            kind={categoryId || kind}
            categories={categoryOptions}
            onKindChange={setKind}
            sort={sort}
            onSortChange={setSort}
          />
        </div>

        {categories.isError && <p role="alert" className="mt-3 text-sm text-destructive">تعذر تحميل التصنيفات. <button className="underline" onClick={() => void categories.refetch()}>إعادة المحاولة</button></p>}

        <p className="mt-8 text-xs font-medium text-foreground" aria-live="polite">
          {isLoading ? '…' : partsCountLabel(total)}
        </p>

        <div className="mt-4">
          {isLoading ? (
            <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div key={i}>
                  <Skeleton className="aspect-[3/2] w-full rounded-none" />
                  <Skeleton className="mt-4 h-3 w-16" />
                  <Skeleton className="mt-2 h-5 w-3/5" />
                </div>
              ))}
            </div>
          ) : isError ? (
            <div className="space-y-3 text-sm text-foreground" role="alert">
              <p>تعذّر تحميل المكتبة: {getErrorText(error)}</p>
              <button type="button" className="pi-btn pi-btn-outline btn-effect--sweep" onClick={() => void refetch()}>
                إعادة المحاولة
              </button>
            </div>
          ) : parts.length === 0 ? (
            <EmptyState
              icon={<PackageSearch className="size-7" />}
              title="ما لقينا نموذج بهذه المواصفات"
              description="جرّب تغيير البحث أو التصنيف."
            />
          ) : (
            <>
              <div
                className="grid gap-x-6 gap-y-10 transition-opacity sm:grid-cols-2 lg:grid-cols-3"
                aria-busy={isPlaceholderData}
                style={isPlaceholderData ? { opacity: 0.6 } : undefined}
              >
                {parts.map((part, index) => (
                  <Reveal key={part.id} index={index % 3}>
                    <PartCard part={part} />
                  </Reveal>
                ))}
              </div>
              <Pagination className="mt-12" page={page} pageCount={pageCount} onPageChange={setPage} />
            </>
          )}
        </div>
      </Container>
    </div>
  )
}
