<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppLogo from '../components/AppLogo.vue'
import { backend } from '../lib'
import { auth, refreshAuth } from '../lib/auth'
import { BackendError } from '../lib/backend'

const router = useRouter()
const route = useRoute()

// details: البريد ورمز الدعوة → verify: رمز التحقق من البريد → invite: إدخال رمز دعوة لمستخدم مسجل بلا عضوية
type Step = 'details' | 'verify' | 'invite'
const step = ref<Step>(auth.user && !auth.role ? 'invite' : 'details')
const email = ref(auth.user?.email ?? '')
const invite = ref('')
const otp = ref('')
// الرمز من ٦ إلى ٨ أرقام حسب إعداد Supabase. نقبل الأرقام العربية ونحذف المسافات.
const otpClean = computed(() => otp.value.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/\D/g, ''))
const otpOk = computed(() => /^\d{6,8}$/.test(otpClean.value))
const busy = ref(false)
const error = ref('')
const info = ref('')

const emailOk = computed(() => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.value.trim()))

function safeNext(): string {
  const n = route.query.next
  return typeof n === 'string' && n.startsWith('/') && !n.startsWith('//') ? n : '/'
}

function message(e: unknown): string {
  if (e instanceof BackendError) {
    if (e.code === 'too_many_attempts') return 'محاولات خاطئة كثيرة. حاول مرة أخرى بعد ساعة.'
    if (e.code === 'invalid_code') return 'رمز التحقق غير صحيح أو انتهت صلاحيته.'
  }
  return 'تعذّر إكمال الطلب. تحقق من الاتصال وحاول مرة أخرى.'
}

async function sendCode() {
  error.value = ''
  if (!emailOk.value) return (error.value = 'اكتب بريدًا إلكترونيًا صحيحًا.')
  busy.value = true
  try {
    await backend.sendLoginCode(email.value.trim().toLowerCase())
    step.value = 'verify'
    info.value = 'أرسلنا رمز تحقق إلى بريدك.'
  } catch (e) {
    error.value = message(e)
  } finally {
    busy.value = false
  }
}

async function verify() {
  error.value = ''
  busy.value = true
  try {
    await backend.verifyLoginCode(email.value.trim().toLowerCase(), otpClean.value)
    await refreshAuth()
    if (auth.role) return void router.replace(safeNext())
    if (invite.value.trim()) return void (await redeem())
    step.value = 'invite'
    info.value = ''
  } catch (e) {
    error.value = message(e)
  } finally {
    busy.value = false
  }
}

async function redeem() {
  error.value = ''
  if (!invite.value.trim()) return (error.value = 'اكتب رمز الدعوة.')
  busy.value = true
  try {
    const role = await backend.redeemInvite(invite.value)
    if (!role) {
      step.value = 'invite'
      error.value = 'رمز الدعوة غير صالح أو مستخدم أو منتهٍ، أو أنه مخصص لبريد آخر.'
      return
    }
    await refreshAuth()
    router.replace(safeNext())
  } catch (e) {
    step.value = 'invite'
    error.value = message(e)
  } finally {
    busy.value = false
  }
}

async function switchAccount() {
  await backend.signOut()
  await refreshAuth()
  step.value = 'details'
  otp.value = ''
  error.value = info.value = ''
}
</script>

<template>
  <div class="login">
    <section class="form-side">
      <div class="form-wrap">
        <AppLogo fg="#155C3B" word-color="#155C3B" :size="44" />
        <span class="tag">نسخة تجريبية · بدعوة</span>

        <template v-if="step === 'details'">
          <h1>انضم إلى النسخة التجريبية</h1>
          <p class="muted">الدخول مجاني الآن لمن لديه دعوة. أدخل بريدك ورمز الدعوة الذي وصلك.</p>
          <form class="stack" @submit.prevent="sendCode" novalidate>
            <label class="field">البريد الإلكتروني
              <input v-model="email" class="input ltr" type="email" inputmode="email" autocomplete="email" required placeholder="coach@example.com" />
            </label>
            <label class="field">رمز الدعوة
              <input v-model="invite" class="input ltr" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="SPACE-XXXXXXXX" />
              <small>إن كنت عضوًا بالفعل اتركه فارغًا.</small>
            </label>
            <p v-if="error" class="alert alert-error" role="alert">{{ error }}</p>
            <button class="btn btn-primary btn-block" :disabled="busy">{{ busy ? 'جارٍ الإرسال…' : 'أرسل رمز التحقق' }}</button>
          </form>
          <p class="muted small">ليس لديك دعوة؟ <RouterLink :to="{ name: 'request-invite' }"><b>اطلب دعوة</b></RouterLink></p>
        </template>

        <template v-else-if="step === 'verify'">
          <h1>تحقق من بريدك</h1>
          <p class="muted">{{ info }} <span class="ltr">{{ email }}</span></p>
          <form class="stack" @submit.prevent="verify" novalidate>
            <label class="field">رمز التحقق
              <input v-model="otp" class="input ltr otp" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="••••••" />
              <small v-if="backend.mode === 'demo'">وضع العرض: الرمز 000000</small>
            </label>
            <p v-if="error" class="alert alert-error" role="alert">{{ error }}</p>
            <button class="btn btn-primary btn-block" :disabled="busy || !otpOk">{{ busy ? 'جارٍ التحقق…' : 'ادخل' }}</button>
          </form>
          <button type="button" class="btn btn-text" @click="step = 'details'">تغيير البريد</button>
        </template>

        <template v-else>
          <h1>أدخل رمز الدعوة</h1>
          <p class="muted">حسابك <span class="ltr">{{ auth.user?.email }}</span> مسجل، لكن الدخول إلى المكتبة يحتاج دعوة صالحة.</p>
          <form class="stack" @submit.prevent="redeem" novalidate>
            <label class="field">رمز الدعوة
              <input v-model="invite" class="input ltr" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="SPACE-XXXXXXXX" />
              <small v-if="backend.mode === 'demo'">وضع العرض: DEMO-COACH أو DEMO-ADMIN</small>
            </label>
            <p v-if="error" class="alert alert-error" role="alert">{{ error }}</p>
            <button class="btn btn-primary btn-block" :disabled="busy">{{ busy ? 'جارٍ التحقق…' : 'ادخل المكتبة' }}</button>
          </form>
          <p class="muted small">
            ليس لديك دعوة؟ <RouterLink :to="{ name: 'request-invite' }"><b>اطلب دعوة</b></RouterLink> ·
            <button type="button" class="link-btn" @click="switchAccount">استخدم بريدًا آخر</button>
          </p>
        </template>
      </div>
    </section>

    <aside class="info-side">
      <h2>ماذا تجرّب في هذه النسخة؟</h2>
      <ul>
        <li>مكتبة التمارين حسب المركز والهدف</li>
        <li>الفئات العمرية من <span class="u">U6</span> إلى <span class="u">U21</span></li>
        <li>القوالب الجاهزة للوحدات التدريبية</li>
        <li>بناء الوحدات وطباعتها في المرحلة التالية</li>
      </ul>
      <p class="note">التمارين في هذه النسخة <strong>بانتظار المراجعة</strong> من مدرب مؤهل. نرحّب بملاحظاتك على كل تمرين.</p>
    </aside>
  </div>
</template>

<style scoped>
.login { min-height: 100dvh; display: flex; background: #fff; }
.form-side { flex: 1; display: flex; align-items: center; justify-content: center; padding: 40px 20px; }
.form-wrap { width: 100%; max-width: 440px; display: flex; flex-direction: column; gap: 18px; }
.tag { align-self: flex-start; font-size: 14px; font-weight: 700; color: var(--otxt); background: var(--orl); padding: 5px 12px; border-radius: 999px; }
h1 { font-size: clamp(26px, 3vw, 34px); }
.stack { display: flex; flex-direction: column; gap: 16px; }
.small { font-size: 15px; }
.otp { letter-spacing: .4em; font-size: 22px; text-align: center; }
.link-btn { background: none; border: 0; padding: 0; color: var(--g); font-weight: 700; }
.info-side {
  width: min(42vw, 600px); background: var(--g); color: #fff; display: flex; flex-direction: column;
  justify-content: center; gap: 24px; padding: 48px clamp(32px, 5vw, 80px);
}
.info-side h2 { font-size: 26px; }
.info-side ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 14px; font-size: 17px; }
.info-side li { display: flex; gap: 12px; align-items: center; }
.info-side li::before { content: ''; width: 8px; height: 8px; border-radius: 50%; background: var(--or); flex-shrink: 0; }
.note { background: var(--dark); border-radius: 14px; padding: 16px 18px; color: var(--mintl); font-size: 15px; line-height: 1.7; }
.note strong { color: #fff; }
@media (max-width: 860px) {
  .login { flex-direction: column; }
  .form-side { padding: 28px 20px; }
  .info-side { width: auto; padding: 28px 20px 36px; gap: 16px; }
  .info-side h2 { font-size: 20px; }
  .info-side ul { font-size: 15px; gap: 10px; }
}
</style>
