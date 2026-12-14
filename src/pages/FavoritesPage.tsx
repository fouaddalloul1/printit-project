import { Link } from 'react-router'
import { Heart } from 'lucide-react'
import { useAuthStore } from '@/features/auth'
import { useFavorites } from '@/features/favorites/hooks'
import { PartCard } from '@/features/products/components/PartCard'
import { Container } from '@/shop/shared/components/layout'
import { useTranslation } from '@/shared/hooks/useTranslation'
import { env } from '@/shared/lib/env'

export function FavoritesPage() {
  const { lang } = useTranslation()
  const ar = lang === 'ar'
  const user = useAuthStore((state) => state.user)
  const favorites = useFavorites()
  return (
    <Container className="py-10 sm:py-16">
      <h1 className="flex items-center gap-3 text-3xl font-extrabold"><Heart aria-hidden="true" />{ar ? 'المفضلة' : 'Favorites'}</h1>
      <div className="mt-8" aria-live="polite">
        {env.useMockApi || !user?.isVerified ? <p>{ar ? 'المفضلة متاحة للحسابات المؤكدة في المتجر الحقيقي.' : 'Favorites are available to verified accounts in the live store.'}</p>
          : favorites.isPending ? <p>{ar ? 'جارٍ تحميل المفضلة…' : 'Loading favorites…'}</p>
          : favorites.isError ? <div role="alert"><p>{ar ? 'تعذر تحميل المفضلة.' : 'Could not load favorites.'}</p><button className="mt-3 underline" onClick={() => void favorites.refetch()}>{ar ? 'إعادة المحاولة' : 'Retry'}</button></div>
          : !favorites.data?.length ? <div className="space-y-3"><p>{ar ? 'لا توجد منتجات في المفضلة بعد.' : 'No favorites yet.'}</p><Link className="font-bold underline" to="/products">{ar ? 'تصفح المنتجات' : 'Browse products'}</Link></div>
          : <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">{favorites.data.map((part) => <PartCard key={part.id} part={part} />)}</div>}
      </div>
    </Container>
  )
}
