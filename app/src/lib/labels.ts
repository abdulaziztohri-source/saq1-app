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

export const PHASES = [
  { key: 'warmup', label: 'الإحماء' },
  { key: 'main', label: 'الجزء الرئيسي' },
  { key: 'closing', label: 'الختام' },
] as const

export const FEEDBACK_KINDS = [
  { key: 'suggestion', label: 'اقتراح تحسين' },
  { key: 'error', label: 'خطأ في الشرح' },
  { key: 'safety', label: 'ملاحظة سلامة' },
  { key: 'other', label: 'أخرى' },
] as const
export const feedbackKindLabel = (k: string) => FEEDBACK_KINDS.find((x) => x.key === k)?.label ?? k

export const minutesText = (n: number) => `${arNum(n)} ${n >= 3 && n <= 10 ? 'دقائق' : 'دقيقة'}`

/** تاريخ عربي قصير، مثل «٤ ديسمبر ٢٠٢٦». */
export const dateText = (iso: string) =>
  new Intl.DateTimeFormat('ar', { day: 'numeric', month: 'long', year: 'numeric', numberingSystem: 'arab' }).format(new Date(iso.length === 10 ? iso + 'T12:00:00' : iso))

/** تنبيه ثابت تحت حقول النص الحر. */
export const NO_PLAYER_DATA = 'لا تكتب أسماء اللاعبين أو أي بيانات شخصية عنهم.'

/** توحيد النص العربي للبحث: بلا تشكيل، والهمزات والتاء المربوطة والألف المقصورة موحدة. */
export const norm = (s: string) => s.replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase()

/** «جزء واحد، جزآن، ٣ أجزاء، ١١ جزءًا» */
export function partsCount(n: number): string {
  if (n === 0) return 'لا أجزاء'
  if (n === 1) return 'جزء واحد'
  if (n === 2) return 'جزآن'
  if (n <= 10) return `${arNum(n)} أجزاء`
  return `${arNum(n)} جزءًا`
}
