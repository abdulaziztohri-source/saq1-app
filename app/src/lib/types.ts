export type DrillStatus = 'draft' | 'pending_review' | 'verified'
export type MemberRole = 'coach' | 'admin'

export interface Drill {
  id: string
  number: number
  title: string
  positions: string[]
  goals: string[]
  is_closing: boolean
  age_min: number
  age_max: number
  players_min: number
  players_max: number
  players_text: string
  area: string
  duration_min: number
  duration_text: string
  intensity: string
  setup: string[]
  coaching_points: string[]
  easier: string | null
  harder: string | null
  notes: string[]
  diagram_kind: number
  status: DrillStatus
  reviewer_name: string | null
  reviewed_at: string | null
}

export interface TemplateItem { title: string; drill_number: number | null; minutes: number }
export interface TemplatePhase { key: 'warmup' | 'main' | 'closing'; title: string; items: TemplateItem[] }
export interface SessionTemplate {
  id: string
  sort: number
  title: string
  age_min: number
  age_max: number
  duration_min: number
  phases: TemplatePhase[]
}

export interface InviteRequest {
  id: string
  email: string
  name: string | null
  note: string | null
  status: 'new' | 'invited' | 'declined'
  created_at: string
}

export interface AuthUser { id: string; email: string }
