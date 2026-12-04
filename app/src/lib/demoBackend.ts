import drillsJson from '../data/drills.json'
import templatesJson from '../data/templates.json'
import { BackendError, type Backend } from './backend'
import type { AuthUser, Drill, DrillFeedback, InviteRequest, MemberRole, SessionTemplate, DrillStatus, TrainingSession } from './types'

/**
 * وضع العرض المحلي: لمعاينة التصميم فقط، دون Supabase.
 * لا يوفّر أي حماية حقيقية — كل شيء في متصفحك.
 * رموز العرض: DEMO-COACH (مدرب) و DEMO-ADMIN (مدير). رمز التحقق: 000000.
 */
const KEY = 'spaceplus.demo'
interface State {
  user: AuthUser | null
  role: MemberRole | null
  pendingEmail: string | null
  statuses: Record<string, { status: DrillStatus; reviewer: string | null; reviewedAt: string | null }>
  requests: InviteRequest[]
  sessions: TrainingSession[]
  feedback: DrillFeedback[]
}
const empty = (): State => ({ user: null, role: null, pendingEmail: null, statuses: {}, requests: [], sessions: [], feedback: [] })
const load = (): State => {
  try {
    return { ...empty(), ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
  } catch {
    return empty()
  }
}
const member = () => {
  const s = load()
  if (!s.user || !s.role) throw new BackendError('forbidden')
  return s
}
const save = (s: State) => localStorage.setItem(KEY, JSON.stringify(s))

const baseDrills: Drill[] = (drillsJson as Omit<Drill, 'id' | 'status' | 'reviewer_name' | 'reviewed_at'>[]).map((d) => ({
  ...d,
  id: `demo-${d.number}`,
  status: 'pending_review',
  reviewer_name: null,
  reviewed_at: null,
}))

export function createDemoBackend(): Backend {
  const listeners: (() => void)[] = []
  const emit = () => listeners.forEach((f) => f())
  return {
    mode: 'demo',
    async getUser() {
      return load().user
    },
    onAuthChange(cb) {
      listeners.push(cb)
    },
    async sendLoginCode(email) {
      const s = load()
      s.pendingEmail = email.trim().toLowerCase()
      save(s)
    },
    async verifyLoginCode(email, token) {
      const s = load()
      if (token.trim() !== '000000' || s.pendingEmail !== email.trim().toLowerCase()) throw new BackendError('invalid_code')
      s.user = { id: 'demo-user', email: s.pendingEmail }
      s.role = null
      save(s)
      emit()
    },
    async signOut() {
      const s = load()
      s.user = null
      s.role = null
      save(s)
      emit()
    },
    async getRole() {
      const s = load()
      return s.user ? s.role : null
    },
    async redeemInvite(code) {
      const s = load()
      if (!s.user) throw new BackendError('forbidden')
      const c = code.trim().toUpperCase()
      const role: MemberRole | null = c === 'DEMO-COACH' ? 'coach' : c === 'DEMO-ADMIN' ? 'admin' : null
      if (role) {
        s.role = role
        save(s)
      }
      return role
    },
    async requestInvite({ email, name, note }) {
      const s = load()
      s.requests.unshift({
        id: crypto.randomUUID(),
        email: email.trim().toLowerCase(),
        name: name?.trim() || null,
        note: note?.trim() || null,
        status: 'new',
        created_at: new Date().toISOString(),
      })
      save(s)
    },
    async listDrills() {
      const s = load()
      if (!s.role) throw new BackendError('forbidden')
      return baseDrills
        .map((d) => {
          const o = s.statuses[d.id]
          return o ? { ...d, status: o.status, reviewer_name: o.reviewer, reviewed_at: o.reviewedAt } : d
        })
        .filter((d) => d.status !== 'draft' || s.role === 'admin')
    },
    async listTemplates() {
      if (!load().role) throw new BackendError('forbidden')
      return (templatesJson as Omit<SessionTemplate, 'id' | 'sort'>[]).map((t, i) => ({ ...t, id: `tpl-${i + 1}`, sort: i + 1 }))
    },
    async listSessions() {
      return [...member().sessions].sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    },
    async getSession(id) {
      return member().sessions.find((x) => x.id === id) ?? null
    },
    async saveSession(input) {
      const s = member()
      if (!input.title.trim() || input.items.length > 30) throw new BackendError('limit')
      const now = new Date().toISOString()
      const { id, ...rest } = input
      const i = id ? s.sessions.findIndex((x) => x.id === id) : -1
      if (id && i < 0) throw new BackendError('not_found')
      if (i >= 0) s.sessions[i] = { ...s.sessions[i], ...rest, title: rest.title.trim(), updated_at: now }
      else s.sessions.push({ ...rest, title: rest.title.trim(), id: crypto.randomUUID(), created_at: now, updated_at: now })
      save(s)
      return i >= 0 ? s.sessions[i].id : s.sessions[s.sessions.length - 1].id
    },
    async duplicateSession(id) {
      const s = member()
      const src = s.sessions.find((x) => x.id === id)
      if (!src) throw new BackendError('not_found')
      const now = new Date().toISOString()
      const copy = { ...structuredClone(src), id: crypto.randomUUID(), title: `نسخة من ${src.title}`.slice(0, 120), session_date: null, created_at: now, updated_at: now }
      s.sessions.push(copy)
      save(s)
      return copy.id
    },
    async deleteSession(id) {
      const s = member()
      s.sessions = s.sessions.filter((x) => x.id !== id)
      save(s)
    },
    async sendFeedback({ drillId, kind, message }) {
      const s = member()
      const d = baseDrills.find((x) => x.id === drillId)
      if (!d || message.trim().length < 3) throw new BackendError('unknown')
      s.feedback.unshift({ id: crypto.randomUUID(), drill_id: drillId, kind, message: message.trim(), status: 'new', created_at: new Date().toISOString(), drill: { number: d.number, title: d.title } })
      save(s)
    },
    async listFeedback() {
      return member().feedback
    },
    async setFeedbackStatus(id, status) {
      const s = load()
      if (s.role !== 'admin') throw new BackendError('forbidden')
      s.feedback = s.feedback.map((f) => (f.id === id ? { ...f, status } : f))
      save(s)
    },
    async setDrillStatus(id, status, reviewer, reviewedAt) {
      const s = load()
      if (s.role !== 'admin') throw new BackendError('forbidden')
      if (status === 'verified' && (!reviewer?.trim() || !reviewedAt)) throw new BackendError('unknown', 'verified_needs_review')
      s.statuses[id] = status === 'verified' ? { status, reviewer, reviewedAt } : { status, reviewer: null, reviewedAt: null }
      save(s)
    },
    async createInvite() {
      if (load().role !== 'admin') throw new BackendError('forbidden')
      return 'DEMO-COACH'
    },
    async listInviteRequests() {
      const s = load()
      if (s.role !== 'admin') throw new BackendError('forbidden')
      return s.requests
    },
  }
}
