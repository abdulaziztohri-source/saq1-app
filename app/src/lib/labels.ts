import type { DrillStatus } from './types'

export const POSITIONS = [
  { key: 'gk', label: 'حارس المرمى', short: 'الحراسة' },
  { key: 'def', label: 'المدافعون', short: 'الدفاع' },
  { key: 'mid', label: 'الوسط', short: 'الوسط' },
  { key: 'att', label: 'المهاجمون', short: 'الهجوم' },
] as const

export const GOALS = [
  { key: 'build', label: 'بناء اللعب' },
  { key: 'finish', label: 'الإنهاء' },
  { key: 'poss', label: 'الاستحواذ' },
  { key: 'pass', label: 'التمرير' },
  { key: 'drib', label: 'المراوغة' },
  { key: 'att_trans', label: 'التحول الهجومي' },
  { key: 'def_trans', label: 'التحول الدفاعي' },
  { key: 'cross', label: 'الكرات العرضية' },
] as const

export const AGES = Array.from({ length: 16 }, (_, i) => i + 6) // U6 … U21

export const STATUS_LABEL: Record<DrillStatus, string> = {
  draft: 'مسودة',
  pending_review: 'بانتظار المراجعة',
  verified: 'موثّق',
}

const posMap = Object.fromEntries(POSITIONS.map((p) => [p.key, p.label]))
const goalMap = Object.fromEntries(GOALS.map((g) => [g.key, g.label]))
export const positionLabel = (k: string) => posMap[k] ?? k
export const goalLabel = (k: string) => goalMap[k] ?? k

export const ageRange = (min: number, max: number) => (min === max ? `U${min}` : `U${min}–U${max}`)

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩'
export const arNum = (n: number | string) => String(n).replace(/\d/g, (d) => AR_DIGITS[+d])

/** «تمرين واحد، تمرينان، ٣ تمارين، ١١ تمرينًا» */
export function drillCount(n: number): string {
  if (n === 0) return 'لا تمارين'
  if (n === 1) return 'تمرين واحد'
  if (n === 2) return 'تمرينان'
  if (n <= 10) return `${arNum(n)} تمارين`
  return `${arNum(n)} تمرينًا`
}
