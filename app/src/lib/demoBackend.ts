import drillsJson from '../data/drills.json'
import templatesJson from '../data/templates.json'
import { BackendError, type Backend } from './backend'
import type { AuthUser, Drill, InviteRequest, MemberRole, SessionTemplate, DrillStatus } from './types'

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
}
const load = (): State => {
  try {
    return { user: null, role: null, pendingEmail: null, statuses: {}, requests: [], ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
  } catch {
    return { user: null, role: null, pendingEmail: null, statuses: {}, requests: [] }
  }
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
