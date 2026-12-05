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

export type PhaseKey = 'warmup' | 'main' | 'closing'

/** عنصر في وحدة تدريبية: تمرين من المكتبة أو نشاط حر بعنوان. لا بيانات لاعبين. */
export interface SessionItem {
  phase: PhaseKey
  drill_id: string | null
  custom_title: string | null
  minutes: number
  note: string | null
}

export interface TrainingSession {
  id: string
  title: string
  age_min: number | null
  age_max: number | null
  session_date: string | null
  notes: string | null
  template_id: string | null
  created_at: string
  updated_at: string
  items: SessionItem[]
}

export type SessionInput = Omit<TrainingSession, 'id' | 'created_at' | 'updated_at'> & { id: string | null }

export type FeedbackKind = 'suggestion' | 'error' | 'safety' | 'other'
export interface DrillFeedback {
  id: string
  drill_id: string
  kind: FeedbackKind
  message: string
  status: 'new' | 'read'
  created_at: string
  drill?: { number: number; title: string } | null
}
