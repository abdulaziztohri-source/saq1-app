import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { BackendError, type Backend } from './backend'
import type { Drill, DrillFeedback, InviteRequest, MemberRole, SessionItem, SessionTemplate, DrillStatus, TrainingSession } from './types'

function fail(error: { message?: string; code?: string } | null): never {
  const msg = error?.message ?? ''
  if (msg.includes('too_many_attempts')) throw new BackendError('too_many_attempts')
  if (/too_many_(items|sessions|feedback)/.test(msg)) throw new BackendError('limit', msg)
  if (error?.code === 'P0002' || msg.includes('not_found')) throw new BackendError('not_found')
  if (error?.code === '42501' || msg.includes('forbidden')) throw new BackendError('forbidden')
  throw new BackendError('unknown', msg)
}

type SessionRow = Omit<TrainingSession, 'items'> & { session_items: (SessionItem & { position: number })[] }
const toSession = ({ session_items, ...s }: SessionRow): TrainingSession => ({
  ...s,
  items: [...session_items]
    .sort((a, b) => a.position - b.position)
    .map(({ phase, drill_id, custom_title, minutes, note }) => ({ phase, drill_id, custom_title, minutes, note })),
})
const SESSION_COLS = 'id, title, age_min, age_max, session_date, notes, template_id, created_at, updated_at, session_items(phase, position, drill_id, custom_title, minutes, note)'

export function createSupabaseBackend(url: string, key: string): Backend {
  const sb: SupabaseClient = createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  })

  return {
    mode: 'supabase',
    async getUser() {
      const { data } = await sb.auth.getSession()
      const u = data.session?.user
      return u ? { id: u.id, email: u.email ?? '' } : null
    },
    onAuthChange(cb) {
      sb.auth.onAuthStateChange(() => cb())
    },
    async sendLoginCode(email) {
      const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true } })
      if (error) fail(error)
    },
    async verifyLoginCode(email, token) {
      const { error } = await sb.auth.verifyOtp({ email, token, type: 'email' })
      if (error) throw new BackendError('invalid_code', error.message)
    },
    async signOut() {
      await sb.auth.signOut()
    },
    async getRole() {
      const { data: s } = await sb.auth.getSession()
      if (!s.session) return null
      const { data, error } = await sb.from('members').select('role').eq('user_id', s.session.user.id).maybeSingle()
      if (error) fail(error)
      return (data?.role as MemberRole | undefined) ?? null
    },
    async redeemInvite(code) {
      const { data, error } = await sb.rpc('redeem_invite', { p_code: code })
      if (error) fail(error)
      return (data as MemberRole | null) ?? null
    },
    async requestInvite({ email, name, note }) {
      const { error } = await sb.from('invite_requests').insert({
        email: email.trim().toLowerCase(),
        name: name?.trim() || null,
        note: note?.trim() || null,
      })
      if (error) fail(error)
    },
    async listDrills() {
      const { data, error } = await sb.from('drills').select('*').order('number')
      if (error) fail(error)
      return data as Drill[]
    },
    async listTemplates() {
      const { data, error } = await sb.from('templates').select('*').order('sort')
      if (error) fail(error)
      return data as SessionTemplate[]
    },
    async listSessions() {
      const { data, error } = await sb.from('sessions').select(SESSION_COLS).order('updated_at', { ascending: false })
      if (error) fail(error)
      return (data as unknown as SessionRow[]).map(toSession)
    },
    async getSession(id) {
      const { data, error } = await sb.from('sessions').select(SESSION_COLS).eq('id', id).maybeSingle()
      if (error) {
        if (error.code === '22P02') return null // معرّف غير صالح
        fail(error)
      }
      return data ? toSession(data as unknown as SessionRow) : null
    },
    async saveSession(s) {
      const { data, error } = await sb.rpc('save_session', {
        p_id: s.id,
        p_title: s.title.trim(),
        p_age_min: s.age_min,
        p_age_max: s.age_max,
        p_date: s.session_date || null,
        p_notes: s.notes,
        p_template: s.template_id,
        p_items: s.items,
      })
      if (error) fail(error)
      return data as string
    },
    async duplicateSession(id) {
      const { data, error } = await sb.rpc('duplicate_session', { p_id: id })
      if (error) fail(error)
      return data as string
    },
    async deleteSession(id) {
      const { data, error } = await sb.from('sessions').delete().eq('id', id).select('id')
      if (error) fail(error)
      if (!data?.length) throw new BackendError('not_found')
    },
    async sendFeedback({ drillId, kind, message }) {
      const { error } = await sb.from('drill_feedback').insert({ drill_id: drillId, kind, message: message.trim() })
      if (error) fail(error)
    },
    async listFeedback() {
      const { data, error } = await sb
        .from('drill_feedback')
        .select('id, drill_id, kind, message, status, created_at, drill:drills(number, title)')
        .order('created_at', { ascending: false })
      if (error) fail(error)
      return data as unknown as DrillFeedback[]
    },
    async setFeedbackStatus(id, status) {
      const { data, error } = await sb.from('drill_feedback').update({ status }).eq('id', id).select('id')
      if (error) fail(error)
      if (!data?.length) throw new BackendError('forbidden')
    },
    async setDrillStatus(id: string, status: DrillStatus, reviewer: string | null, reviewedAt: string | null) {
      const patch =
        status === 'verified'
          ? { status, reviewer_name: reviewer, reviewed_at: reviewedAt }
          : { status, reviewer_name: null, reviewed_at: null }
      const { data, error } = await sb.from('drills').update(patch).eq('id', id).select('id')
      if (error) fail(error)
      if (!data?.length) throw new BackendError('forbidden')
    },
    async createInvite({ email, maxUses, days, note }) {
      const { data, error } = await sb.rpc('create_invite', {
        p_email: email || null,
        p_max_uses: maxUses,
        p_days: days,
        p_note: note || null,
      })
      if (error) fail(error)
      return data as string
    },
    async listInviteRequests() {
      const { data, error } = await sb.from('invite_requests').select('*').order('created_at', { ascending: false })
      if (error) fail(error)
      return data as InviteRequest[]
    },
  }
}
