import { Heart } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router'
import { useAuthStore } from '@/features/auth'
import { useTranslation } from '@/shared/hooks/useTranslation'
import { env } from '@/shared/lib/env'
import { cn } from '@/shared/lib/utils'
import { useToast } from '@/shop/shared/components/ui/toast'
import type { Product } from '@/shop/shared/types'
import { useFavoriteMutation, useFavorites } from './hooks'

export function FavoriteButton({ product, className }: { product: Product; className?: string }) {
  const { lang } = useTranslation()
  const ar = lang === 'ar'
  const user = useAuthStore((state) => state.user)
  const initializing = useAuthStore((state) => state.isInitializing)
  const location = useLocation()
  const navigate = useNavigate()
  const { toast } = useToast()
  const favorites = useFavorites()
  const { toggle } = useFavoriteMutation(product)
  if (env.useMockApi || product.isFallback || product.variants === undefined) return null
  const saved = favorites.data?.some((item) => item.id === product.id) ?? false
  const label = user?.isVerified && favorites.isError && !favorites.data ? (ar ? 'إعادة تحميل المفضلة' : 'Retry loading favorites') : saved ? (ar ? 'إزالة من المفضلة' : 'Remove from favorites') : (ar ? 'إضافة إلى المفضلة' : 'Add to favorites')
  const disabled = initializing || Boolean(user?.isVerified && !favorites.data && !favorites.isError)
  return (
    <button type="button" title={label} aria-label={`${label}: ${product.name}`} aria-pressed={saved} disabled={disabled}
      className={cn('inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-card text-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring', disabled && 'opacity-50', className)}
      onClick={() => {
        if (!user) { navigate('/login', { state: { from: location } }); return }
        if (!user.isVerified) { toast({ title: ar ? 'تحقق من بريدك الإلكتروني أولاً' : 'Verify your email first', variant: 'error' }); return }
        if (!favorites.data) { void favorites.refetch(); return }
        toggle()
      }}>
      <Heart aria-hidden="true" className={cn('size-5', saved && 'fill-current text-destructive')} />
    </button>
  )
}
