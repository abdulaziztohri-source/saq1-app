// اختبار صلاحيات المرحلة الثانية (الوحدات والملاحظات) على مشروع Supabase اختباري، عبر المفتاح العام وجلسات حقيقية.
// يشغّل اختبارات المرحلة الأولى أولًا لأنها تنشئ العضوية. لا يستخدم service_role.
// الاستخدام: SB_URL=… SB_KEY=… TEST_PASSWORD=… node scripts/remote-rls-test-phase2.mjs
import { phase1, tests } from './remote-rls-test.mjs'
const { ok, mail } = tests

const { admin, coach, other, brute, anon } = await phase1()
console.log('— المرحلة الثانية —')
const drills = (await coach.from('drills').select('id, number').order('number')).data
const d = (n) => drills.find((x) => x.number === n).id

// المدرب الآخر يصبح عضوًا بدعوة جديدة
const { data: code2 } = await admin.rpc('create_invite', { p_email: mail('other'), p_max_uses: 1, p_days: 1, p_note: 'اختبار آلي ٢' })
ok((await other.rpc('redeem_invite', { p_code: code2 })).data === 'coach', 'مدرب ثانٍ يدخل بدعوة')

// ١. حفظ وقراءة وتعديل
const items = [
  { phase: 'warmup', drill_id: d(11), minutes: 12 },
  { phase: 'main', drill_id: d(7), minutes: 15 },
  { phase: 'closing', custom_title: 'مباراة حرة', minutes: 20 },
]
const save = (c, id, title, its) =>
  c.rpc('save_session', { p_id: id, p_title: title, p_age_min: 12, p_age_max: 14, p_date: '2026-12-10', p_notes: 'اختبار', p_template: null, p_items: its })
const s1 = await save(coach, null, 'وحدة اختبار', items)
ok(!s1.error && !!s1.data, 'المدرب يحفظ وحدة')
const sid = s1.data
const read = await coach.from('sessions').select('title, session_items(phase, position, minutes)').eq('id', sid).single()
ok(read.data?.session_items.length === 3, 'المدرب يقرأ وحدته بعناصرها الثلاثة')
const s2 = await save(coach, sid, 'وحدة معدلة', [{ phase: 'main', drill_id: d(7), minutes: 18 }, { phase: 'warmup', drill_id: d(11), minutes: 10 }])
const r2 = await coach.from('session_items').select('phase, minutes, position').eq('session_id', sid).order('position')
ok(!s2.error && r2.data?.map((x) => `${x.phase}:${x.minutes}`).join(',') === 'main:18,warmup:10', 'الترتيب والمدد المعدلة محفوظة')
const dup = await coach.rpc('duplicate_session', { p_id: sid })
ok(!dup.error && (await coach.from('sessions').select('title').eq('id', dup.data).single()).data?.title === 'نسخة من وحدة معدلة', 'نسخ الوحدة')
const del = await coach.from('sessions').delete().eq('id', dup.data).select('id')
ok(del.data?.length === 1 && (await coach.from('session_items').select('id').eq('session_id', dup.data)).data?.length === 0, 'حذف النسخة وعناصرها')

// ٢. حدود
const many = Array.from({ length: 31 }, () => ({ phase: 'main', custom_title: 't', minutes: 5 }))
ok(!!(await save(coach, null, 'كثير', many)).error, 'أكثر من ٣٠ جزءًا مرفوض')
ok(!!(await save(coach, null, 'مدة', [{ phase: 'main', custom_title: 't', minutes: 500 }])).error, 'المدة غير المنطقية مرفوضة')
ok(!!(await save(coach, null, '   ', [])).error, 'العنوان الفارغ مرفوض')

// ٣. مدرب آخر
ok((await other.from('sessions').select('id')).data?.length === 0, 'مدرب آخر لا يرى الوحدة')
ok((await other.from('session_items').select('id')).data?.length === 0, 'مدرب آخر لا يرى العناصر')
ok(((await other.from('sessions').update({ title: 'اختراق' }).eq('id', sid).select('id')).data ?? []).length === 0, 'مدرب آخر لا يعدّل الوحدة')
ok(((await other.from('sessions').delete().eq('id', sid).select('id')).data ?? []).length === 0, 'مدرب آخر لا يحذف الوحدة')
ok(!!(await other.rpc('duplicate_session', { p_id: sid })).error, 'مدرب آخر لا ينسخ الوحدة')
ok(!!(await save(other, sid, 'x', [])).error, 'مدرب آخر لا يحفظ فوق الوحدة')
ok(!!(await other.from('session_items').insert({ session_id: sid, phase: 'main', position: 9, custom_title: 'دخيل', minutes: 5 })).error, 'مدرب آخر لا يضيف عناصر')
ok((await coach.from('sessions').select('title').eq('id', sid).single()).data?.title === 'وحدة معدلة', 'وحدة المدرب لم تتغير')
ok((await admin.from('sessions').select('id')).data?.length === 0, 'المدير لا يرى وحدات المدربين')

// ٤. غير العضو والزائر
ok(!!(await save(brute, null, 'x', [])).error, 'غير العضو لا ينشئ وحدة')
ok(!!(await brute.from('sessions').insert({ title: 'x' })).error, 'غير العضو لا يُدخل وحدة مباشرة')
ok(!!(await anon.rpc('is_member')).error, 'الزائر لا يستدعي is_member')
ok(!!(await anon.from('sessions').select('id')).error, 'الزائر لا يقرأ الوحدات')
ok(!!(await anon.from('drill_feedback').select('id')).error, 'الزائر لا يقرأ الملاحظات')
ok(!!(await anon.rpc('save_session', { p_id: null, p_title: 'x', p_age_min: null, p_age_max: null, p_date: null, p_notes: null, p_template: null, p_items: [] })).error, 'الزائر لا يحفظ وحدة')

// ٥. الملاحظات
const coachId = (await coach.auth.getUser()).data.user.id
const otherId = (await other.auth.getUser()).data.user.id
ok(!(await coach.from('drill_feedback').insert({ drill_id: d(7), kind: 'suggestion', message: 'المسافة أكبر من اللازم لفئة U12' })).error, 'المدرب يرسل ملاحظة')
ok((await coach.from('drill_feedback').select('id')).data?.length === 1, 'المدرب يرى ملاحظته')
ok(!!(await coach.from('drill_feedback').insert({ drill_id: d(7), kind: 'error', message: 'ab' })).error, 'الملاحظة القصيرة مرفوضة')
ok(!!(await coach.from('drill_feedback').insert({ drill_id: d(7), kind: 'error', message: 'باسم غيري', user_id: otherId })).error, 'لا يرسل ملاحظة باسم غيره')
ok(((await coach.from('drill_feedback').update({ status: 'read' }).eq('user_id', coachId).select('id')).data ?? []).length === 0, 'المدرب لا يغيّر حالة الملاحظة')
ok((await other.from('drill_feedback').select('id')).data?.length === 0, 'مدرب آخر لا يقرأ ملاحظات غيره')
ok(!!(await brute.from('drill_feedback').insert({ drill_id: d(7), kind: 'other', message: 'غير عضو' })).error, 'غير العضو لا يرسل ملاحظات')
const adminFb = (await admin.from('drill_feedback').select('id, drill:drills(number)')).data ?? []
ok(adminFb.length === 1 && adminFb[0].drill?.number === 7, 'المدير يقرأ الملاحظات مع رقم التمرين')
ok(((await admin.from('drill_feedback').update({ status: 'read' }).eq('id', adminFb[0]?.id).select('id')).data ?? []).length === 1, 'المدير يغيّر حالة الملاحظة')
ok(!!(await admin.from('drill_feedback').update({ message: 'تعديل النص' }).eq('id', adminFb[0]?.id)).error, 'لا أحد يعدّل نص الملاحظة')

// ٦. المحتوى لم يتغير
const all = (await admin.from('drills').select('status')).data ?? []
ok(all.length === 20 && all.every((x) => x.status === 'pending_review'), 'كل التمارين ما زالت بانتظار المراجعة')

const s = tests.summary()
console.log(`\n${s.pass} نجح، ${s.fail} فشل`)
process.exit(s.fail ? 1 : 0)
