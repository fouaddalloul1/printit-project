const arabicNumber = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })

/** 45 ل.س – price format used on the details page design. */
export function formatLs(value: number, lang: 'ar' | 'en' = 'ar'): string {
  const amount = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(value)
  return `${amount} ${lang === 'ar' ? 'ل.س' : 'SYP'}`
}

/** Arabic-Indic digits for small counters (quantity…). */
export function toArabicDigits(value: number): string {
  return arabicNumber.format(value)
}

/** Arabic dual/plural agreement for the results line ("6 نماذج"). */
export function partsCountLabel(count: number): string {
  if (count === 0) return 'لا توجد نماذج مطابقة'
  if (count === 1) return 'نموذج واحد'
  if (count === 2) return 'نموذجان'
  const n = arabicNumber.format(count)
  return count <= 10 ? `${n} نماذج` : `${n} نموذجاً`
}
