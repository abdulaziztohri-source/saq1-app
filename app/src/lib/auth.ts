import { reactive } from 'vue'
import { backend } from '.'
import { clearContentCache } from './content'
import type { AuthUser, MemberRole } from './types'

export const auth = reactive({
  ready: false,
  user: null as AuthUser | null,
  role: null as MemberRole | null,
})

let loading: Promise<void> | null = null
export function refreshAuth(): Promise<void> {
  loading = (async () => {
    auth.user = await backend.getUser()
    auth.role = auth.user ? await backend.getRole().catch(() => null) : null
    auth.ready = true
  })()
  return loading
}
export const ensureAuth = () => (auth.ready ? Promise.resolve() : (loading ?? refreshAuth()))

backend.onAuthChange(() => {
  clearContentCache()
  void refreshAuth()
})

export const isMember = () => auth.role !== null
export const isAdmin = () => auth.role === 'admin'
