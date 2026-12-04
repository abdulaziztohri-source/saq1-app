<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import StatusBadge from '../components/StatusBadge.vue'
import { backend } from '../lib'
import { clearContentCache } from '../lib/content'
import { STATUS_LABEL, ageRange, arNum, dateText, feedbackKindLabel } from '../lib/labels'
import { BackendError } from '../lib/backend'
import type { Drill, DrillFeedback, DrillStatus, InviteRequest } from '../lib/types'

// الواجهة تخفي هذه الصفحة عن غير المدير، والخادم (RLS) يرفض أي تعديل من غيره.
const tab = ref<'drills' | 'invites' | 'requests' | 'feedback'>('drills')
const drills = ref<Drill[]>([])
const requests = ref<InviteRequest[]>([])
const feedback = ref<DrillFeedback[]>([])
const error = ref('')

onMounted(load)
async function load() {
  error.value = ''
  try {
    ;[drills.value, requests.value, feedback.value] = await Promise.all([backend.listDrills(), backend.listInviteRequests(), backend.listFeedback()])
  } catch (e) {
    error.value = e instanceof BackendError && e.code === 'forbidden' ? 'غير مصرح لك.' : 'تعذّر التحميل.'
  }
}

// تغيير الحالة
const editing = ref<string | null>(null)
const form = reactive({ status: 'pending_review' as DrillStatus, reviewer: '', date: '', confirm: false, error: '', busy: false })
function edit(d: Drill) {
  editing.value = d.id
  Object.assign(form, { status: d.status, reviewer: d.reviewer_name ?? '', date: d.reviewed_at ?? '', confirm: false, error: '', busy: false })
}
async function save(d: Drill) {
  form.error = ''
  if (form.status === 'verified') {
    if (!form.reviewer.trim() || !form.date) return (form.error = '«موثّق» يتطلب اسم المدرب المراجع وتاريخ المراجعة.')
    if (!form.confirm) return (form.error = 'أكّد أن المراجعة تمت فعلًا من مدرب مؤهل.')
  }
  form.busy = true
  try {
    await backend.setDrillStatus(d.id, form.status, form.reviewer.trim() || null, form.date || null)
    clearContentCache()
    editing.value = null
    await load()
  } catch {
    form.error = 'رفض الخادم التعديل.'
  } finally {
    form.busy = false
  }
}

// الملاحظات
const newFeedback = () => feedback.value.filter((f) => f.status === 'new').length
async function toggleRead(f: DrillFeedback) {
  const status = f.status === 'new' ? 'read' : 'new'
  try {
    await backend.setFeedbackStatus(f.id, status)
    f.status = status
  } catch {
    error.value = 'رفض الخادم التعديل.'
  }
}

// الدعوات
const inv = reactive({ email: '', maxUses: 1, days: 14, note: '', code: '', error: '', busy: false })
async function createInvite() {
  inv.error = inv.code = ''
  inv.busy = true
  try {
    inv.code = await backend.createInvite({ email: inv.email.trim(), maxUses: inv.maxUses, days: inv.days, note: inv.note.trim() })
  } catch {
    inv.error = 'تعذّر إنشاء الدعوة.'
  } finally {
    inv.busy = false
  }
}
const copied = ref(false)
async function copy() {
  await navigator.clipboard?.writeText(inv.code)
  copied.value = true
  setTimeout(() => (copied.value = false), 1500)
}
</script>

<template>
  <div class="admin">
    <h1>الإدارة</h1>
    <div class="tabs" role="tablist">
      <button role="tab" :aria-selected="tab === 'drills'" @click="tab = 'drills'">حالة التمارين</button>
      <button role="tab" :aria-selected="tab === 'invites'" @click="tab = 'invites'">إنشاء دعوة</button>
      <button role="tab" :aria-selected="tab === 'requests'" @click="tab = 'requests'">طلبات الدعوة <span v-if="requests.length">({{ arNum(requests.length) }})</span></button>
      <button role="tab" :aria-selected="tab === 'feedback'" @click="tab = 'feedback'">ملاحظات المدربين <span v-if="newFeedback()">({{ arNum(newFeedback()) }} جديدة)</span></button>
    </div>
    <p v-if="error" class="alert alert-error" role="alert">{{ error }}</p>

    <section v-if="tab === 'drills'" class="card pad">
      <p class="muted">«موثّق» لا تُعتمد إلا بعد مراجعة فعلية من مدرب مؤهل، مع اسمه وتاريخ المراجعة. «مسودة» لا يراها المدربون.</p>
      <ul class="rows">
        <li v-for="d in drills" :key="d.id" class="row">
          <div class="row-main">
            <span class="num">{{ arNum(d.number) }}</span>
            <div class="grow">
              <b>{{ d.title }}</b>
              <span class="muted small"><span class="u">{{ ageRange(d.age_min, d.age_max) }}</span><template v-if="d.reviewer_name"> · راجعه {{ d.reviewer_name }} في <span class="ltr">{{ d.reviewed_at }}</span></template></span>
            </div>
            <StatusBadge :status="d.status" />
            <button v-if="editing !== d.id" type="button" class="btn btn-ghost sm" @click="edit(d)">تغيير</button>
          </div>
          <form v-if="editing === d.id" class="edit" @submit.prevent="save(d)">
            <label class="field">الحالة
              <select v-model="form.status" class="input">
                <option v-for="(l, k) in STATUS_LABEL" :key="k" :value="k">{{ l }}</option>
              </select>
            </label>
            <template v-if="form.status === 'verified'">
              <label class="field">اسم المدرب المراجع ورخصته
                <input v-model="form.reviewer" class="input" maxlength="120" />
              </label>
              <label class="field">تاريخ المراجعة
                <input v-model="form.date" class="input" type="date" />
              </label>
              <label class="confirm"><input v-model="form.confirm" type="checkbox" /> أؤكد أن هذا التمرين رُوجع فعلًا من مدرب مؤهل.</label>
            </template>
            <p v-if="form.error" class="alert alert-error" role="alert">{{ form.error }}</p>
            <div class="actions">
              <button class="btn btn-green sm" :disabled="form.busy">حفظ</button>
              <button type="button" class="btn btn-text sm" @click="editing = null">إلغاء</button>
            </div>
          </form>
        </li>
      </ul>
    </section>

    <section v-else-if="tab === 'invites'" class="card pad narrow">
      <form class="stack" @submit.prevent="createInvite">
        <label class="field">بريد المدعو <small>(اختياري: يقيّد الدعوة بهذا البريد)</small>
          <input v-model="inv.email" class="input ltr" type="email" />
        </label>
        <div class="two">
          <label class="field">عدد مرات الاستخدام
            <input v-model.number="inv.maxUses" class="input" type="number" min="1" max="100" />
          </label>
          <label class="field">صالحة لمدة (أيام)
            <input v-model.number="inv.days" class="input" type="number" min="1" max="90" />
          </label>
        </div>
        <label class="field">ملاحظة داخلية <small>(اختياري)</small>
          <input v-model="inv.note" class="input" maxlength="200" />
        </label>
        <p v-if="inv.error" class="alert alert-error">{{ inv.error }}</p>
        <button class="btn btn-primary" :disabled="inv.busy">أنشئ رمز دعوة</button>
      </form>
      <div v-if="inv.code" class="code-box" role="status">
        <p>الرمز يظهر <b>مرة واحدة فقط</b> ولا يُحفظ نصًا. انسخه الآن وأرسله للمدرب.</p>
        <div class="code"><span class="ltr">{{ inv.code }}</span><button type="button" class="btn btn-green sm" @click="copy">{{ copied ? 'تم النسخ' : 'نسخ' }}</button></div>
      </div>
    </section>

    <section v-else-if="tab === 'feedback'" class="card pad">
      <p class="muted">ملاحظات المدربين على التمارين. لا يراها إلا المدير وصاحب الملاحظة.</p>
      <p v-if="!feedback.length" class="muted">لا توجد ملاحظات.</p>
      <ul class="rows">
        <li v-for="f in feedback" :key="f.id" class="row" :class="{ unread: f.status === 'new' }">
          <div class="row-main">
            <div class="grow">
              <span class="small">
                <span class="kind">{{ feedbackKindLabel(f.kind) }}</span>
                <RouterLink v-if="f.drill" :to="{ name: 'drill', params: { number: f.drill.number } }">تمرين {{ arNum(f.drill.number) }}: {{ f.drill.title }}</RouterLink>
                · {{ dateText(f.created_at) }}
              </span>
              <p class="fb-msg">{{ f.message }}</p>
            </div>
            <button type="button" class="btn btn-ghost sm" @click="toggleRead(f)">{{ f.status === 'new' ? 'تمت القراءة' : 'إعادة كجديدة' }}</button>
          </div>
        </li>
      </ul>
    </section>

    <section v-else class="card pad">
      <p class="muted">الطلب لا يمنح دخولًا. أنشئ دعوة لمن تقبله وأرسلها له بنفسك.</p>
      <p v-if="!requests.length" class="muted">لا توجد طلبات.</p>
      <ul class="rows">
        <li v-for="r in requests" :key="r.id" class="row">
          <div class="row-main">
            <div class="grow">
              <b class="ltr">{{ r.email }}</b>
              <span class="muted small">{{ r.name }}<template v-if="r.note"> · {{ r.note }}</template></span>
            </div>
            <span class="muted small ltr">{{ r.created_at.slice(0, 10) }}</span>
          </div>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.admin { display: flex; flex-direction: column; gap: 18px; }
.tabs { display: flex; gap: 6px; flex-wrap: wrap; border-bottom: 1px solid var(--line); }
.tabs button { background: none; border: 0; padding: 10px 14px; font-weight: 700; color: var(--muted); border-bottom: 3px solid transparent; }
.tabs button[aria-selected='true'] { color: var(--g); border-bottom-color: var(--or); }
.pad { padding: 20px; display: flex; flex-direction: column; gap: 14px; }
.narrow { max-width: 560px; }
.rows { list-style: none; margin: 0; padding: 0; }
.row { border-top: 1px solid var(--line); padding: 12px 0; }
.row-main { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
.num { width: 32px; height: 32px; border-radius: 8px; background: var(--mintl); color: var(--g); display: grid; place-items: center; font-weight: 800; flex-shrink: 0; }
.grow { flex: 1; min-width: 200px; display: flex; flex-direction: column; }
.small { font-size: 14px; }
.sm { min-height: 38px; padding: 0 14px; font-size: 14px; }
.edit { margin-top: 12px; padding: 14px; background: var(--light); border-radius: 12px; display: grid; gap: 12px; max-width: 520px; }
.confirm { display: flex; gap: 8px; align-items: flex-start; font-size: 15px; }
.actions { display: flex; gap: 8px; }
.stack { display: flex; flex-direction: column; gap: 14px; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.unread { box-shadow: inset 4px 0 0 var(--or); padding-inline-start: 12px; }
.kind { font-weight: 800; color: var(--otxt); margin-inline-end: 6px; }
.fb-msg { white-space: pre-line; margin-top: 4px; }
.code-box { background: var(--orl); border-radius: 12px; padding: 14px; display: flex; flex-direction: column; gap: 10px; color: var(--otxt); }
.code { display: flex; align-items: center; justify-content: space-between; gap: 10px; background: #fff; border-radius: 10px; padding: 8px 8px 8px 14px; font-family: 'Outfit', monospace; font-size: 20px; color: var(--ink); }
</style>
