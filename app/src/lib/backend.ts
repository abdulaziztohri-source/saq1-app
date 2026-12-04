import type {
  AuthUser, Drill, DrillFeedback, DrillStatus, FeedbackKind, InviteRequest, MemberRole, SessionInput, SessionTemplate,
  TrainingSession,
} from './types'

/** واجهة موحدة لمصدر البيانات: Supabase أو وضع العرض المحلي. */
export interface Backend {
  readonly mode: 'supabase' | 'demo'
  getUser(): Promise<AuthUser | null>
  onAuthChange(cb: () => void): void
  /** يرسل رمز تحقق لمرة واحدة إلى البريد. */
  sendLoginCode(email: string): Promise<void>
  verifyLoginCode(email: string, token: string): Promise<void>
  signOut(): Promise<void>
  /** دور العضو، أو null إن لم يكن عضوًا بعد. */
  getRole(): Promise<MemberRole | null>
  /** يعيد الدور عند النجاح، أو null إن كان الرمز غير صالح. */
  redeemInvite(code: string): Promise<MemberRole | null>
  requestInvite(input: { email: string; name?: string; note?: string }): Promise<void>
  listDrills(): Promise<Drill[]>
  listTemplates(): Promise<SessionTemplate[]>
  // الوحدات التدريبية: كل مدرب يرى وحداته فقط (RLS).
  listSessions(): Promise<TrainingSession[]>
  getSession(id: string): Promise<TrainingSession | null>
  /** ينشئ أو يحدّث الوحدة وعناصرها دفعة واحدة، ويعيد معرّفها. */
  saveSession(input: SessionInput): Promise<string>
  duplicateSession(id: string): Promise<string>
  deleteSession(id: string): Promise<void>
  // الملاحظات على التمارين: المدرب يرسل ويرى ملاحظاته، والمدير يرى الكل.
  sendFeedback(input: { drillId: string; kind: FeedbackKind; message: string }): Promise<void>
  listFeedback(): Promise<DrillFeedback[]>
  // للمدير فقط (يرفضها الخادم لغيره)
  setDrillStatus(id: string, status: DrillStatus, reviewer: string | null, reviewedAt: string | null): Promise<void>
  createInvite(input: { email?: string; maxUses: number; days: number; note?: string }): Promise<string>
  listInviteRequests(): Promise<InviteRequest[]>
  setFeedbackStatus(id: string, status: 'new' | 'read'): Promise<void>
}

export type BackendErrorCode = 'too_many_attempts' | 'limit' | 'not_found' | 'forbidden' | 'invalid_code' | 'network' | 'unknown'
export class BackendError extends Error {
  code: BackendErrorCode
  constructor(code: BackendErrorCode, message?: string) {
    super(message ?? code)
    this.code = code
  }
}
