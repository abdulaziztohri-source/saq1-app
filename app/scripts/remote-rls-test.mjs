// اختبار الصلاحيات على مشروع Supabase حقيقي (بيئة اختبار فقط) عبر المفتاح العام وجلسات حقيقية.
// يحتاج حسابات اختبار مُنشأة مسبقًا (انظر README). لا يستخدم service_role.
// الاستخدام: SB_URL=… SB_KEY=… TEST_PASSWORD=… node scripts/remote-rls-test.mjs
import { createClient } from '@supabase/supabase-js'

const { SB_URL, SB_KEY, TEST_PASSWORD } = process.env
if (!SB_URL || !SB_KEY || !TEST_PASSWORD) throw new Error('SB_URL, SB_KEY, TEST_PASSWORD مطلوبة')
const DOMAIN = process.env.TEST_DOMAIN ?? 'spaceplus-test.dev'
const mail = (n) => `test-${n}@${DOMAIN}`

let pass = 0, fail = 0
const ok = (cond, msg) => { if (cond) { pass++; console.log('PASS', msg) } else { fail++; console.log('FAIL', msg) } }
const client = () => createClient(SB_URL, SB_KEY, { auth: { persistSession: false, autoRefreshToken: false } })
async function as(name) {
  const c = client()
  const { error } = await c.auth.signInWithPassword({ email: mail(name), password: TEST_PASSWORD })
  if (error) throw new Error(`login ${name}: ${error.message}`)
  return c
}

export const tests = { ok, as, client, mail, summary: () => ({ pass, fail }) }

export async function phase1() {
  const anon = client()
  // زائر
  ok((await anon.from('drills').select('id')).error?.code === '42501', 'الزائر لا يقرأ التمارين')
  ok((await anon.from('templates').select('id')).error?.code === '42501', 'الزائر لا يقرأ القوالب')
  ok(!!(await anon.rpc('redeem_invite', { p_code: 'X' })).error, 'الزائر لا يستخدم الدعوة')
  const req = await anon.from('invite_requests').insert({ email: 'visitor@example.com', name: 'زائر اختبار' })
  ok(!req.error, 'الزائر يرسل طلب دعوة')
  ok(!!(await anon.from('invite_requests').select('id')).error, 'الزائر لا يقرأ طلبات الدعوة')

  // مدير ينشئ دعوة للمدرب
  const admin = await as('admin')
  const { data: code, error: ce } = await admin.rpc('create_invite', { p_email: mail('coach'), p_max_uses: 1, p_days: 1, p_note: 'اختبار آلي' })
  ok(!ce && /^SPACE-[A-Z2-9]{8}$/.test(code ?? ''), 'المدير ينشئ رمز دعوة')

  // مستخدم مسجل بلا دعوة
  const coach = await as('coach')
  await coach.from('invite_requests').insert({ email: mail('coach') })
  ok((await coach.from('members').select('role')).data?.length === 0, 'طلب الدعوة لا يمنح عضوية')
  ok((await coach.from('drills').select('id')).data?.length === 0, 'غير العضو لا يرى التمارين')

  // رمز لبريد آخر
  const other = await as('other')
  ok((await other.rpc('redeem_invite', { p_code: code })).data === null, 'الرمز المقيد ببريد آخر مرفوض')

  // المدرب يستخدم الرمز
  ok((await coach.rpc('redeem_invite', { p_code: ' ' + code.toLowerCase() })).data === 'coach', 'المدرب يدخل بالرمز')
  const drills = (await coach.from('drills').select('id,status')).data ?? []
  ok(drills.length === 20, 'المدرب يرى ٢٠ تمرينًا')
  ok(drills.every((d) => d.status === 'pending_review'), 'كل التمارين بانتظار المراجعة')
  ok((await coach.from('templates').select('id')).data?.length === 6, 'المدرب يرى ٦ قوالب')
  ok((await coach.from('invites').select('id')).data?.length === 0, 'المدرب لا يرى الدعوات')
  ok((await coach.from('invite_requests').select('id')).data?.length === 0, 'المدرب لا يقرأ طلبات الدعوة')
  const upd = await coach.from('drills').update({ status: 'verified', reviewer_name: 'x', reviewed_at: '2026-01-01' }).eq('number', 1).select('id')
  ok(!upd.error ? upd.data.length === 0 : true, 'المدرب لا يغيّر حالة التمرين')
  ok(!!(await coach.from('members').update({ role: 'admin' }).eq('user_id', drills.length && (await coach.auth.getUser()).data.user.id)).error, 'المدرب لا يغيّر دوره')
  ok(!!(await coach.rpc('create_invite', { p_email: null, p_max_uses: 1, p_days: 1, p_note: null })).error, 'المدرب لا ينشئ دعوات')
  ok((await other.rpc('redeem_invite', { p_code: code })).data === null, 'الرمز المستهلك مرفوض')

  // حد المحاولات
  const brute = await as('brute')
  for (let i = 0; i < 5; i++) await brute.rpc('redeem_invite', { p_code: 'SPACE-WRONG' + i })
  const r6 = await brute.rpc('redeem_invite', { p_code: 'SPACE-WRONG6' })
  ok(r6.error?.message?.includes('too_many_attempts'), 'حد المحاولات الخاطئة يعمل')

  // المدير و«موثّق»
  const v = await admin.from('drills').update({ status: 'verified' }).eq('number', 1).select('id')
  ok(v.error?.code === '23514', '«موثّق» يُرفض دون مراجع وتاريخ')
  ok(((await admin.from('drills').select('status').eq('number', 1)).data ?? [])[0]?.status === 'pending_review', 'التمرين ١ بقي بانتظار المراجعة')
  ok(((await admin.from('invite_requests').select('id')).data ?? []).length >= 2, 'المدير يقرأ طلبات الدعوة')
  return { admin, coach, other, brute, anon }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await phase1()
  const s = tests.summary()
  console.log(`\n${s.pass} نجح، ${s.fail} فشل`)
  process.exit(s.fail ? 1 : 0)
}
