import { ChevronDown, Search } from 'lucide-react'
import { cn } from '@/shop/shared/lib/utils'
import { PART_KINDS, PART_SORTS, type PartSort } from '@/features/products/config/partFilters'

const fieldClass =
  'h-11 w-full appearance-none border border-border bg-card text-sm text-foreground outline-none transition focus:border-primary focus:ring-3 focus:ring-primary/20'

function SelectBox({
  label,
  value,
  onChange,
  className,
  children,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  className?: string
  children: React.ReactNode
}) {
  return (
    <label className={cn('relative block', className)}>
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value)} className={cn(fieldClass, 'ps-4 pe-9')}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute inset-y-0 end-3 my-auto size-4 text-muted-foreground" />
    </label>
  )
}

/** Same order as the design (right → left): search, category, sort. The search icon sits at the far end. */
export function PartsToolbar({
  search,
  onSearchChange,
  kind,
  onKindChange,
  categories = PART_KINDS,
  sort,
  onSortChange,
}: {
  search: string
  onSearchChange: (value: string) => void
  kind: string
  onKindChange: (value: string) => void
  categories?: { value: string; label: string }[]
  sort: PartSort
  onSortChange: (value: PartSort) => void
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <label className="relative block flex-1">
        <span className="sr-only">بحث في مكتبة القطع</span>
        <input
          type="search"
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="شو عم تدوّر؟"
          className={cn(fieldClass, 'ps-4 pe-11 placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden')}
        />
        <Search className="pointer-events-none absolute inset-y-0 end-4 my-auto size-4 text-muted-foreground" />
      </label>

      <SelectBox
        label="التصنيف"
        value={kind}
        onChange={onKindChange}
        className="sm:w-32"
      >
        <option value="">الكل</option>
        {categories.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </SelectBox>

      <SelectBox label="الترتيب" value={sort} onChange={(value) => onSortChange(value as PartSort)} className="sm:w-44">
        {PART_SORTS.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </SelectBox>
    </div>
  )
}
