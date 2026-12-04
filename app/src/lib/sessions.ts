import type { Drill, SessionItem, SessionTemplate, TrainingSession } from './types'

export const totalMinutes = (items: SessionItem[]) => items.reduce((n, i) => n + (Number(i.minutes) || 0), 0)

/** عنوان العنصر: عنوان التمرين إن وُجد، وإلا العنوان الحر. */
export function itemTitle(item: SessionItem, drills: Map<string, Drill>): string {
  if (item.drill_id) return drills.get(item.drill_id)?.title ?? item.custom_title ?? 'تمرين لم يعد متاحًا'
  return item.custom_title ?? ''
}

/** يحوّل القالب إلى عناصر وحدة. التمرين غير المتاح في المكتبة يصبح نشاطًا حرًا بعنوانه. */
export function itemsFromTemplate(t: SessionTemplate, drills: Drill[]): SessionItem[] {
  const byNumber = new Map(drills.map((d) => [d.number, d]))
  return t.phases.flatMap((p) =>
    p.items.map((it) => {
      const d = it.drill_number != null ? byNumber.get(it.drill_number) : undefined
      return { phase: p.key, drill_id: d?.id ?? null, custom_title: d ? null : it.title, minutes: it.minutes, note: null }
    }),
  )
}

/** أقرب وحدة قادمة (اليوم أو بعده)، وإلا آخر وحدة عُدّلت. */
export function nextSession(list: TrainingSession[]): TrainingSession | null {
  const today = new Date().toISOString().slice(0, 10)
  const upcoming = list.filter((s) => s.session_date && s.session_date >= today).sort((a, b) => a.session_date!.localeCompare(b.session_date!))
  return upcoming[0] ?? list[0] ?? null
}
