export type ID = string

export interface User {
  id: ID
  name: string
  email: string
  phone: string
}

export type ProductCategory = 'ready' | 'custom'

/** Library (مكتبة القطع) taxonomy – drives the category select. */
export type PartKind = 'home' | 'workshop' | 'gifts' | 'spare'
export type PartMaterial = 'PETG' | 'PLA' | 'ABS'
export type PartArtwork = 'handle' | 'knobs'

export interface Product {
  id: ID
  name: string
  brand: string
  category: ProductCategory
  price: number
  /** Canonical server price in SYP major units; null means unavailable. Absent for demo products. */
  startingPrice?: number | null
  oldPrice?: number
  rating: number
  reviews: number
  badge?: string
  description: string
  specs: Array<{ label: string; value: string }>
  /* ---- Library parts (all optional so existing products are unaffected) ---- */
  partKind?: PartKind
  /** Small grey line above the title on the library card, e.g. "ديكور". */
  categoryLabel?: string
  /** White tag over the photo, e.g. "جاهز للطباعة". */
  tag?: string
  /** Line under the title on the library card (the price is confirmed after review). */
  priceNote?: string
  material?: PartMaterial
  /** One-line summary under the title, e.g. "140 × 32 × 20 مم · خامة PETG". */
  subtitle?: string
  /** Shows the "يُصنع عند الطلب" tag on the card. */
  madeToOrder?: boolean
  /** Real photo URL. When missing, `artwork` (an illustration) is rendered instead. */
  image?: string
  artwork?: PartArtwork
  /** Extra words the search box matches (device names, model numbers…). */
  keywords?: string[]
  /** Three quick-glance tiles under the photo on the details page. */
  highlights?: Array<{ value: string; label: string }>
  /** Colour choices offered on the details page (first one is the default). */
  colors?: string[]
  /** e.g. "3–5 أيام عمل" – shown under the add-to-cart button. */
  leadTime?: string
  /** Real backend variants (live mode only). When present, the cart uses `variant.id` and `variant.price`. */
  variants?: ProductVariant[]
  /** Demo model shown only because the catalog API was unreachable / empty: it cannot be ordered. */
  isFallback?: boolean
}

/** One orderable variant of a backend catalog product (`POST /orders` takes its `id` as `variantId`). */
export interface ProductVariant {
  id: ID
  color?: string
  material?: string
  price: number
  /** Units in stock; the server re-checks this at checkout. */
  stock: number
}

export interface PartFilters {
  search?: string
  kinds?: PartKind[]
  categoryId?: string
  /** 1-based page number. */
  page?: number
  /** Items per page (the library design shows 12 cards). */
  limit?: number
}

/** One page of the library, plus what is needed to draw the pager. */
export interface PartsPage {
  items: Product[]
  total: number
  page: number
  pageSize: number
}

export interface CartLine {
  productId: ID
  /** Sent to POST /api/v1/orders as `variantId` (falls back to productId in mock mode). */
  variantId?: ID
  name: string
  /** Short variant description shown under the name, e.g. "كحلي · PETG · 140 × 32 × 20 مم". */
  subtitle?: string
  image?: string
  price: number
  quantity: number
}

export type OrderStatus = 'quote-ready' | 'designing' | 'manufacturing' | 'shipped' | 'delivered' | 'cancelled'
export type OrderKind = 'custom' | 'library'

export interface Order {
  /** Shown to the customer as the order number, e.g. "PN-1042". */
  id: ID
  kind: OrderKind
  /** "مقبض باب غسالة" */
  partName: string
  /** "طلب مخصص" / "من المكتبة" */
  sourceLabel: string
  /** "قُدِّم في 24 تشرين الثاني" */
  placedLabel: string
  createdAt: string
  status: OrderStatus
  total: number
  items: Array<{ name: string; quantity: number; price: number }>
  /** Short lines under the part name on the tracking page. */
  specLines: string[]
  /** One-line spec summary shown in the orders list, e.g. "كحلي · قطعة واحدة · 120 × 32 × 24 مم · PETG". */
  listSpec?: string
  customerName: string
  awaitingPayment?: boolean
  /** What the customer owes right now: nothing (paid), the full amount (pending) or cash at the door. */
  paymentState?: 'pending' | 'paid' | 'on-delivery'
  address: string
  /** Label of the method the customer chose, e.g. "الدفع عند الاستلام". */
  paymentMethod: string
  /** Photo of the part, when there is one. */
  image?: string
}

export interface TrackingStep {
  id: ID
  title: string
  description?: string
  done: boolean
  date?: string
}

/* ---------------------------------------------------------------- Auth */

export interface LoginInput {
  email: string
  password: string
}

export interface RegisterInput {
  name: string
  email: string
  phone: string
  password: string
}

export interface VerifyInput {
  code: string
}

/* ---------------------------------------------------------------- Custom requests & services */

export interface QuoteRequest {
  id: ID
}

export interface Quote {
  id: ID
  partName: string
  validUntil: string
  lines: Array<{ label: string; amount: number }>
  total: number
}

export interface Service {
  id: ID
  title: string
  summary: string
  points: string[]
  to: string
  ctaLabel: string
  image: string
}

export interface ProcessStep {
  id: ID
  title: string
  body: string
}

export interface MaterialInfo {
  name: string
  title: string
  bestFor: string
  note: string
}
