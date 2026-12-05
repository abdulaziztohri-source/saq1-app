<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import DrillDiagram from '../components/DrillDiagram.vue'
import StatusBadge from '../components/StatusBadge.vue'
import Icon from '../components/Icon.vue'
import { backend } from '../lib'
import { BackendError } from '../lib/backend'
import { loadDrills } from '../lib/content'
import { FEEDBACK_KINDS, NO_PLAYER_DATA, ageRange, arNum, dateText, goalLabel, positionLabel } from '../lib/labels'
import type { Drill, FeedbackKind } from '../lib/types'

const route = useRoute()
const drill = ref<Drill | null>(null)
const loading = ref(true)
const error = ref('')

onMounted(async () => {
  try {
    const n = Number(route.params.number)
    drill.value = (await loadDrills()).find((d) => d.number === n) ?? null
    if (drill.value) document.title = `${drill.value.title} — SPACE++`
  } catch {
    error.value = 'تعذّر تحميل التمرين. حاول تحديث الصفحة.'
  } finally {
    loading.value = false
  }
})

const facts = computed(() => {
  const d = drill.value
  if (!d) return []
  return [
    { label: 'الفئة', value: ageRange(d.age_min, d.age_max), ltr: true },
    { label: 'اللاعبون', value: d.players_text },
    { label: 'المساحة', value: d.area },
    { label: 'المدة', value: d.duration_text },
    { label: 'الشدة', value: d.intensity },
  ]
})

// الملاحظات
const fb = reactive({ open: false, kind: 'suggestion' as FeedbackKind, message: '', busy: false, error: '', sent: false })
async function sendFeedback() {
  fb.error = ''
  if (fb.message.trim().length < 3) return (fb.error = 'اكتب ملاحظتك في ٣ أحرف على الأقل.')
  fb.busy = true
  try {
    await backend.sendFeedback({ drillId: drill.value!.id, kind: fb.kind, message: fb.message })
    Object.assign(fb, { sent: true, open: false, message: '' })
  } catch (e) {
    fb.error = e instanceof BackendError && e.code === 'limit' ? 'وصلت إلى حد الملاحظات اليومي (٢٠). حاول غدًا.' : 'تعذّر الإرسال. حاول مرة أخرى.'
  } finally {
    fb.busy = false
  }
}
</script>

<template>
  <div class="drill-page">
    <RouterLink :to="{ name: 'library' }" class="back"><Icon name="chevron" :size="18" /> المكتبة</RouterLink>
    <p v-if="loading" class="muted">جارٍ التحميل…</p>
    <p v-else-if="error" class="alert alert-error" role="alert">{{ error }}</p>
    <div v-else-if="!drill" class="card empty">
      <h1>التمرين غير موجود</h1>
      <p class="muted">ربما حُذف أو لم يعد متاحًا.</p>
      <RouterLink :to="{ name: 'library' }" class="btn btn-green">العودة إلى المكتبة</RouterLink>
    </div>

    <template v-else>
      <header class="head">
        <div class="titles">
          <div class="badges">
            <StatusBadge :status="drill.status" />
            <span class="num">تمرين {{ arNum(drill.number) }}</span>
          </div>
          <h1>{{ drill.title }}</h1>
          <p class="tags">
            <span v-for="p in drill.positions" :key="p" class="chip small">{{ positionLabel(p) }}</span>
            <span v-for="g in drill.goals" :key="g" class="chip small">{{ goalLabel(g) }}</span>
          </p>
        </div>
        <RouterLink :to="{ name: 'session-new', query: { add: drill.id } }" class="btn btn-primary">أضف إلى وحدة</RouterLink>
      </header>

      <p v-if="drill.status === 'verified' && drill.reviewer_name" class="alert alert-info">
        راجعه {{ drill.reviewer_name }}<template v-if="drill.reviewed_at"> بتاريخ {{ dateText(drill.reviewed_at) }}</template>.
      </p>
      <p v-else class="alert alert-warn">هذا التمرين لم يراجعه مدرب مؤهل بعد. استخدمه بحكمك المهني، وأرسل لنا أي ملاحظة.</p>

      <div class="grid">
        <div class="pitch card"><DrillDiagram :kind="drill.diagram_kind" :label="`رسم توضيحي: ${drill.title}`" :size="300" /></div>
        <dl class="facts card">
          <div v-for="f in facts" :key="f.label">
            <dt>{{ f.label }}</dt>
            <dd :class="{ u: f.ltr }">{{ f.value }}</dd>
          </div>
        </dl>
      </div>

      <section class="card block">
        <h2>طريقة التنظيم</h2>
        <ol><li v-for="(s, i) in drill.setup" :key="i">{{ s }}</li></ol>
      </section>
      <section class="card block" v-if="drill.coaching_points.length">
        <h2>نقاط التدريب</h2>
        <ul><li v-for="(s, i) in drill.coaching_points" :key="i">{{ s }}</li></ul>
      </section>
      <div class="two" v-if="drill.easier || drill.harder">
        <section class="card block" v-if="drill.easier"><h2>للتسهيل</h2><p>{{ drill.easier }}</p></section>
        <section class="card block" v-if="drill.harder"><h2>للتصعيب</h2><p>{{ drill.harder }}</p></section>
      </div>
      <section class="card block" v-if="drill.notes.length">
        <h2>ملاحظات</h2>
        <ul><li v-for="(s, i) in drill.notes" :key="i">{{ s }}</li></ul>
      </section>

      <section class="card block feedback">
        <div class="fb-head">
          <div>
            <h2>عندك ملاحظة على هذا التمرين؟</h2>
            <p class="muted">تصل إلى فريق المراجعة فقط. لا تُنشر للمدربين الآخرين.</p>
          </div>
          <button v-if="!fb.open" type="button" class="btn btn-ghost" @click="(fb.open = true), (fb.sent = false)">أرسل ملاحظة</button>
        </div>
        <p v-if="fb.sent" class="alert alert-info" role="status">وصلت ملاحظتك، شكرًا لك.</p>
        <form v-if="fb.open" class="fb-form" @submit.prevent="sendFeedback">
          <fieldset class="kinds">
            <legend>نوع الملاحظة</legend>
            <label v-for="k in FEEDBACK_KINDS" :key="k.key" class="chip" :class="{ on: fb.kind === k.key }">
              <input v-model="fb.kind" type="radio" name="kind" :value="k.key" class="sr-only" />{{ k.label }}
            </label>
          </fieldset>
          <div class="field">
            <label for="fb-msg">ملاحظتك</label>
            <textarea id="fb-msg" v-model="fb.message" class="input" rows="4" maxlength="1000" required></textarea>
            <small>{{ NO_PLAYER_DATA }} ({{ arNum(fb.message.length) }}/١٠٠٠)</small>
          </div>
          <p v-if="fb.error" class="alert alert-error" role="alert">{{ fb.error }}</p>
          <div class="actions">
            <button class="btn btn-primary" :disabled="fb.busy">{{ fb.busy ? 'جارٍ الإرسال…' : 'إرسال' }}</button>
            <button type="button" class="btn btn-text" @click="fb.open = false">إلغاء</button>
          </div>
        </form>
      </section>
    </template>
  </div>
</template>

<style scoped>
.drill-page { display: flex; flex-direction: column; gap: 16px; max-width: 980px; margin: 0 auto; }
.back { display: inline-flex; align-items: center; gap: 4px; font-weight: 700; align-self: flex-start; }
.back :deep(svg) { transform: scaleX(-1); }
.empty { padding: 32px; display: flex; flex-direction: column; gap: 12px; align-items: flex-start; }
.head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.titles { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.badges { display: flex; gap: 8px; align-items: center; }
.num { font-size: 13px; color: var(--muted); }
h1 { font-size: clamp(24px, 3vw, 32px); }
.tags { display: flex; flex-wrap: wrap; gap: 6px; }
.chip.small { font-size: 13px; padding: 2px 10px; min-height: 0; pointer-events: none; }
.grid { display: grid; grid-template-columns: 1.2fr 1fr; gap: 16px; }
.pitch { background: var(--grass); border: 0; display: grid; place-items: center; padding: 20px; }
.pitch :deep(svg) { width: 100%; max-width: 340px; height: auto; }
.facts { margin: 0; padding: 8px 20px; display: flex; flex-direction: column; }
.facts div { display: flex; justify-content: space-between; gap: 12px; padding: 12px 0; border-bottom: 1px solid var(--line); }
.facts div:last-child { border-bottom: 0; }
dt { color: var(--muted); }
dd { margin: 0; font-weight: 700; text-align: end; }
.block { padding: 18px 22px; }
.block h2 { font-size: 18px; margin-bottom: 8px; }
.block ol { list-style: arabic-indic; }
.block ol, .block ul { margin: 0; padding-inline-start: 22px; display: flex; flex-direction: column; gap: 6px; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.fb-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
.fb-form { display: flex; flex-direction: column; gap: 14px; margin-top: 14px; }
.kinds { border: 0; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: 8px; }
.kinds legend { font-weight: 700; margin-bottom: 8px; padding: 0; }
.kinds label { cursor: pointer; }
.kinds label:has(:focus-visible) { outline: 3px solid var(--or); outline-offset: 2px; }
.actions { display: flex; gap: 8px; }
@media (max-width: 760px) {
  .grid, .two { grid-template-columns: 1fr; }
  .head .btn { width: 100%; }
}
</style>
