import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { ArrowLeft, ChevronDown, Heart, LogOut, Menu, Package, ShoppingCart, User, X } from 'lucide-react'
import { ROUTES } from '@/shared/lib/routes'
import { SERVICES_ROUTES } from '@/features/services/routes'
import { buttonVariants } from '@/shared/components/ui/buttonVariants'
import { useTranslation } from '@/shared/hooks/useTranslation'
import { cn } from '@/shared/lib/utils'
import { selectCartCount, useCartStore } from '@/features/cart/store/cart.store'
import { useAuthStore, useLogout } from '@/features/auth'
import { NotificationsBell } from '@/features/notifications/components/NotificationsBell'
import { BrandLogo } from '@/shared/components/layout/BrandLogo'
import { Container } from '@/shared/components/layout/Container'
import { LanguageMenu } from '@/shared/components/layout/LanguageMenu'
import { ThemeToggle } from '@/shared/components/layout/ThemeToggle'

/* Navbar link styles: the active page is bold and underlined, as in the design. */

// whitespace-nowrap: a link never wraps onto two lines ("من نحن", "تتبع الطلب").
// Slightly tighter between 1024px and 1280px, normal size from xl.
const linkClass =
  'inline-flex min-h-11 items-center whitespace-nowrap rounded-lg px-2 py-2 text-[13px] transition-colors duration-200 xl:px-3 xl:text-sm'

const accountItem = 'flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-start text-sm font-medium hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

function navLinkClass({ isActive }: { isActive: boolean }) {
  return cn(
    linkClass,
    isActive
      ? 'font-bold text-foreground underline decoration-2 underline-offset-[10px] dark:decoration-primary'
      : 'font-medium text-foreground/80 hover:text-foreground',
  )
}

export function SiteHeader() {
  const { t, lang } = useTranslation()
  const ar = lang === 'ar'
  const user = useAuthStore((state) => state.user)
  const isInitializing = useAuthStore((state) => state.isInitializing)
  const logout = useLogout()
  const cartCount = useCartStore(selectCartCount)
  const [menuOpen, setMenuOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const accountRef = useRef<HTMLDivElement>(null)
  const accountTrigger = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!accountOpen) return
    const onPointer = (event: PointerEvent) => {
      if (!accountRef.current?.contains(event.target as Node)) setAccountOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setAccountOpen(false); accountTrigger.current?.focus() }
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('pointerdown', onPointer); document.removeEventListener('keydown', onKey) }
  }, [accountOpen])
  const { pathname, hash } = useLocation()
  const onHowItWorks = pathname === ROUTES.home && hash === '#how-it-works'

  const closeMenu = () => { setMenuOpen(false); setAccountOpen(false) }

  // Primary navigation stays in one row; orders live in the account menu.
  const navItems = (
    <>
      <NavLink
        to={ROUTES.home}
        end
        className={({ isActive }) => navLinkClass({ isActive: isActive && !onHowItWorks })}
        onClick={closeMenu}
      >
        {t.nav.home}
      </NavLink>

      {/* خدماتنا */}
      <NavLink
        to={SERVICES_ROUTES.root}
        className={() => navLinkClass({ isActive: pathname.startsWith('/services') })}
        onClick={closeMenu}
      >
        {t.nav.services}
      </NavLink>

      <NavLink to={ROUTES.library} className={navLinkClass} onClick={closeMenu}>
        {t.nav.library}
      </NavLink>

      <NavLink to={ROUTES.about} className={navLinkClass} onClick={closeMenu}>
        {t.nav.about}
      </NavLink>

      <NavLink to={ROUTES.contact} className={navLinkClass} onClick={closeMenu}>
        {t.nav.contact}
      </NavLink>

    </>
  )

  const loginButton = (
    <Link
      to={ROUTES.login}
      onClick={closeMenu}
      className={cn(
        buttonVariants({ size: 'lg' }),
        'group h-11 gap-2.5 whitespace-nowrap rounded-lg px-4 text-sm font-bold xl:px-5',
      )}
    >
      {t.nav.login}
      <ArrowLeft className="transition-transform ltr:-scale-x-100 rtl:group-hover:-translate-x-1 ltr:group-hover:translate-x-1" />
    </Link>
  )

  const cartLink = (
    <Link
      to={ROUTES.cart}
      onClick={closeMenu}
      aria-label={t.nav.cart}
      title={t.nav.cart}
      className="relative inline-flex size-11 items-center justify-center rounded-lg text-foreground outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
    >
      <ShoppingCart className="size-5" />
      {cartCount > 0 && (
        <span className="absolute -end-0.5 -top-0.5 min-w-4 rounded-full bg-primary px-1 text-[10px] font-bold leading-4 text-primary-foreground">
          {cartCount}
        </span>
      )}
    </Link>
  )

  const accountItems = (
    <>
      <Link to={ROUTES.account} onClick={closeMenu} className={accountItem}><User className="size-4" />{ar ? 'حسابي' : 'My account'}</Link>
      <Link to={ROUTES.orders} onClick={closeMenu} className={accountItem}><Package className="size-4" />{t.nav.orders}</Link>
      <Link to={ROUTES.favorites} onClick={closeMenu} className={accountItem}><Heart className="size-4" />{ar ? 'المفضلة' : 'Favorites'}</Link>
    </>
  )
  const logoutButton = <button type="button" className={cn(accountItem, 'w-full text-destructive')} onClick={() => { closeMenu(); void logout().catch(() => undefined) }}><LogOut className="size-4" />{t.nav.logout}</button>
  const settings = <div className="flex flex-wrap items-center gap-2"><ThemeToggle /><LanguageMenu /></div>
  const accountMenu = user ? (
    <div className="relative hidden lg:block" ref={accountRef}>
      <button ref={accountTrigger} type="button" aria-label={ar ? 'قائمة الحساب' : 'Account menu'} aria-expanded={accountOpen} onClick={() => setAccountOpen((value) => !value)} className="inline-flex h-11 items-center gap-1 rounded-lg px-2 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <User className="size-5" /><ChevronDown className="size-3.5" />
      </button>
      {accountOpen && <div className="absolute end-0 top-full z-50 mt-2 w-64 rounded-xl border bg-card p-2 shadow-lg">
        <p className="truncate px-3 py-2 text-sm font-bold">{user.fullName}</p>
        <div className="border-t py-1">{accountItems}</div>
        <div className="border-y p-2">{settings}</div>
        {logoutButton}
      </div>}
    </div>
  ) : null

  return (
    <header className="sticky top-0 z-30 border-b bg-card/95 backdrop-blur-sm">
      <Container className="relative flex h-[72px] items-center gap-3 lg:h-[76px] xl:gap-4">
        <Link to={ROUTES.home} aria-label={t.nav.brandAria} onClick={closeMenu} className="inline-flex min-h-11 shrink-0 items-center"><BrandLogo size="sm" animated /></Link>
        <nav className="hidden items-center lg:flex xl:gap-0.5">{navItems}</nav>
        <div className="ms-auto flex min-w-0 items-center gap-1 sm:gap-2">
          {user && <Link to={ROUTES.favorites} onClick={closeMenu} title={ar ? 'المفضلة' : 'Favorites'} aria-label={ar ? 'المفضلة' : 'Favorites'} className="hidden size-11 shrink-0 items-center justify-center rounded-lg hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:inline-flex"><Heart className="size-5" /></Link>}
          {user && <NotificationsBell key={user.id} />}
          {cartLink}
          {isInitializing ? null : user ? accountMenu : <div className="hidden items-center gap-2 lg:flex">{settings}{loginButton}</div>}
          <button type="button" onClick={() => setMenuOpen((open) => !open)} aria-expanded={menuOpen} aria-label={menuOpen ? t.nav.closeMenu : t.nav.openMenu} className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg border bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden">{menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}</button>
        </div>
      </Container>
      {menuOpen && <div className="max-h-[70dvh] overflow-y-auto border-t bg-card lg:hidden">
        <Container className="space-y-3 py-3">
          <nav className="flex flex-col">{navItems}</nav>
          {user && <div className="border-t pt-2"><p className="truncate px-3 py-2 text-sm font-bold">{user.fullName}</p>{accountItems}</div>}
          <div className="border-t pt-3">{settings}</div>
          {isInitializing ? null : user ? logoutButton : loginButton}
        </Container>
      </div>}
    </header>
  )
}
