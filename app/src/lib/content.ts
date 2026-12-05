import { backend } from '.'
import type { Drill, SessionTemplate } from './types'

// نسخة مؤقتة من التمارين والقوالب أثناء التصفح، حتى لا تُحمَّل في كل شاشة.
let drills: Promise<Drill[]> | null = null
let templates: Promise<SessionTemplate[]> | null = null

export const loadDrills = () => (drills ??= backend.listDrills().catch((e) => ((drills = null), Promise.reject(e))))
export const loadTemplates = () =>
  (templates ??= backend.listTemplates().catch((e) => ((templates = null), Promise.reject(e))))
export function clearContentCache() {
  drills = null
  templates = null
}
