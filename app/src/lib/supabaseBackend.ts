import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { BackendError, type Backend } from './backend'
import type { Drill, InviteRequest, MemberRole, SessionTemplate, DrillStatus } from './types'

function fail(error: { message?: string; code?: string } | null): never {
  const msg = error?.message ?? ''
  if (msg.includes('too_many_attempts')) throw new BackendError('too_many_attempts')
  if (error?.code === '42501' || msg.includes('forbidden')) throw new BackendError('forbidden')
  throw new BackendError('unknown', msg)
}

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
