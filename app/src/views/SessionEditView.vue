<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
import Icon from '../components/Icon.vue'
import DrillDiagram from '../components/DrillDiagram.vue'
import StatusBadge from '../components/StatusBadge.vue'
import { backend } from '../lib'
import { BackendError } from '../lib/backend'
import { loadDrills, loadTemplates } from '../lib/content'
import { AGES, NO_PLAYER_DATA, PHASES, ageRange, arNum, minutesText, norm, partsCount } from '../lib/labels'
import { itemTitle, itemsFromTemplate, totalMinutes } from '../lib/sessions'
import type { Drill, PhaseKey, SessionItem } from '../lib/types'

/**
 * إنشاء وحدة وتعديلها. الحفظ يمر عبر save_session في الخادم، وRLS يضمن أن المدرب
 * لا يقرأ أو يعدّل إلا وحداته، ولا يضيف إلا تمارين مسموحًا له برؤيتها.
 */
type Row = SessionItem & { key: number }
let nextKey = 1
const toRow = (i: SessionItem): Row => ({ ...i, key: nextKey++ })

const route = useRoute()
const router = useRouter()
const id = ref<string | null>(typeof route.params.id === 'string' ? route.params.id : null)
const drills = ref<Drill[]>([])
const drillMap = computed(() => new Map(drills.value.map((d) => [d.id, d])))
const loading = ref(true)
const notFound = ref(false)
const error = ref('')
const saved = ref(route.query.saved === '1')
const titleError = ref(false)
const titleInput = ref<HTMLInputElement | null>(null)
const TITLE_MSG = 'اكتب عنوانًا للوحدة.'
function clearTitleError() {
  titleError.value = false
  if (error.value === TITLE_MSG) error.value = ''
}
const busy = ref(false)
const dirty = ref(false)

const form = reactive({
  title: '',
  age_min: null as number | null,
  age_max: null as number | null,
  session_date: '' as string,
  notes: '',
  template_id: null as string | null,
})
const rows = ref<Row[]>([])

onMounted(async () => {
  try {
    drills.value = await loadDrills()
    if (id.value) {
      const s = await backend.getSession(id.value)
      if (!s) return void (notFound.value = true)
      Object.assign(form, { title: s.title, age_min: s.age_min, age_max: s.age_max, session_date: s.session_date ?? '', notes: s.notes ?? '', template_id: s.template_id })
      rows.value = s.items.map(toRow)
    } else {
      const tid = route.query.template
      if (typeof tid === 'string') {
        const t = (await loadTemplates()).find((x) => x.id === tid)
        if (t) {
          Object.assign(form, { title: t.title, age_min: t.age_min, age_max: t.age_max, template_id: t.id })
          rows.value = itemsFromTemplate(t, drills.value).map(toRow)
        }
      }
      const add = route.query.add
      const d = typeof add === 'string' ? drillMap.value.get(add) : undefined
      if (d) {
        rows.value.push(toRow({ phase: d.is_closing ? 'closing' : 'main', drill_id: d.id, custom_title: null, minutes: d.duration_min, note: null }))
        if (!form.title) Object.assign(form, { title: `وحدة: ${d.title}`.slice(0, 120), age_min: d.age_min, age_max: d.age_max })
      }
    }
  } catch {
    error.value = 'تعذّر التحميل. حاول تحديث الصفحة.'
  } finally {
    loading.value = false
    setTimeout(() => watch([form, rows], () => ((dirty.value = true), (saved.value = false)), { deep: true }))
  }
})

const byPhase = (p: PhaseKey) => rows.value.filter((r) => r.phase === p)
const total = computed(() => totalMinutes(rows.value))

function move(r: Row, dir: -1 | 1) {
  // التحريك داخل المرحلة، وعند حدّها ينتقل إلى المرحلة المجاورة.
  const same = byPhase(r.phase)
  const i = same.indexOf(r)
  const target = same[i + dir]
  if (target) {
    const a = rows.value.indexOf(r)
    const b = rows.value.indexOf(target)
    ;[rows.value[a], rows.value[b]] = [rows.value[b], rows.value[a]]
    return
  }
  const pi = PHASES.findIndex((p) => p.key === r.phase) + dir
  if (pi < 0 || pi >= PHASES.length) return
  r.phase = PHASES[pi].key
  const rest = rows.value.filter((x) => x !== r)
  const phaseRows = rest.filter((x) => x.phase === r.phase)
  // يدخل في آخر المرحلة السابقة أو أول المرحلة التالية.
  const anchor = dir === -1 ? phaseRows[phaseRows.length - 1] : phaseRows[0]
  const at = anchor ? rest.indexOf(anchor) + (dir === -1 ? 1 : 0) : rest.length
  rest.splice(at, 0, r)
  rows.value = rest
}
const canMove = (r: Row, dir: -1 | 1) => {
  const same = byPhase(r.phase)
  const i = same.indexOf(r)
  return !!same[i + dir] || (dir === -1 ? r.phase !== 'warmup' : r.phase !== 'closing')
}
// حقل الدقائق يعرض الأرقام العربية مثل بقية الصفحة، ويقبل الكتابة بأيّ الشكلين.
function setMinutes(r: Row, e: Event) {
  const el = e.target as HTMLInputElement
  const digits = el.value.replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/\D/g, '').slice(0, 3)
  r.minutes = digits ? Number(digits) : 0
  el.value = digits ? arNum(digits) : ''
}
const removeRow = (r: Row) => (rows.value = rows.value.filter((x) => x !== r))
function addCustom(phase: PhaseKey) {
  rows.value.push(toRow({ phase, drill_id: null, custom_title: '', minutes: 10, note: null }))
}

// اختيار تمرين من المكتبة
const picker = ref<HTMLDialogElement | null>(null)
const pickPhase = ref<PhaseKey>('main')
const pickQ = ref('')
const pickList = computed(() => {
  const t = norm(pickQ.value.trim())
  const list = t ? drills.value.filter((d) => norm(d.title).includes(t)) : drills.value
  // نُظهر أولًا التمارين المناسبة لفئة الوحدة.
  const fits = (d: Drill) => !form.age_min || (d.age_min <= (form.age_max ?? form.age_min) && d.age_max >= form.age_min)
  return [...list].sort((a, b) => Number(fits(b)) - Number(fits(a)) || a.number - b.number)
})
function openPicker(phase: PhaseKey) {
  pickPhase.value = phase
  pickQ.value = ''
  picker.value?.showModal()
}
function pick(d: Drill) {
  rows.value.push(toRow({ phase: pickPhase.value, drill_id: d.id, custom_title: null, minutes: d.duration_min, note: null }))
  picker.value?.close()
}

function validate(): string {
  titleError.value = !form.title.trim()
  if (titleError.value) {
    titleInput.value?.focus()
    return TITLE_MSG
  }
  if (form.age_min && form.age_max && form.age_min > form.age_max) return 'الفئة العمرية غير صحيحة: «من» أكبر من «إلى».'
  if (rows.value.length > 30) return 'الحد الأقصى ٣٠ جزءًا في الوحدة.'
  for (const r of rows.value) {
    if (!r.drill_id && !r.custom_title?.trim()) return 'اكتب عنوانًا لكل نشاط حر، أو احذفه.'
    if (!Number.isInteger(Number(r.minutes)) || r.minutes < 1 || r.minutes > 120) return 'مدة كل جزء من ١ إلى ١٢٠ دقيقة.'
  }
  return ''
}

async function save() {
  error.value = validate()
  if (error.value) return
  busy.value = true
  try {
    const order = PHASES.map((p) => p.key)
    const items = [...rows.value]
      .sort((a, b) => order.indexOf(a.phase) - order.indexOf(b.phase))
      .map(({ phase, drill_id, custom_title, minutes, note }) => ({ phase, drill_id, custom_title: drill_id ? null : custom_title?.trim() || null, minutes: Number(minutes), note }))
    const newId = await backend.saveSession({
      id: id.value,
      title: form.title.trim(),
      age_min: form.age_min,
      age_max: form.age_max ?? form.age_min,
      session_date: form.session_date || null,
      notes: form.notes.trim() || null,
      template_id: form.template_id,
      items,
    })
    dirty.value = false
    saved.value = true
    // وحدة جديدة: Vue Router يعيد استخدام هذا المكوّن نفسه بعد replace، فنحدّث id هنا
    // حتى يكون الحفظ التالي تعديلًا للوحدة نفسها لا وحدة جديدة.
    if (!id.value) {
      id.value = newId
      await router.replace({ name: 'session-edit', params: { id: newId }, query: { saved: '1' } })
    }
  } catch (e) {
    error.value =
      e instanceof BackendError && e.code === 'limit'
        ? 'تجاوزت الحد المسموح (٣٠ جزءًا للوحدة، أو ٢٠٠ وحدة).'
        : e instanceof BackendError && e.code === 'not_found'
          ? 'هذه الوحدة لم تعد موجودة.'
          : 'تعذّر الحفظ. تحقق من الاتصال وحاول مرة أخرى.'
  } finally {
    busy.value = false
  }
}

// تنبيه قبل مغادرة تعديلات غير محفوظة
onBeforeRouteLeave(() => (!dirty.value || window.confirm('لديك تعديلات غير محفوظة. هل تريد المغادرة دونها؟')))
const onUnload = (e: BeforeUnloadEvent) => {
  if (dirty.value) e.preventDefault()
}
window.addEventListener('beforeunload', onUnload)
onBeforeUnmount(() => window.removeEventListener('beforeunload', onUnload))
</script>

<template>
  <div class="page">
    <RouterLink :to="{ name: 'sessions' }" class="back"><Icon name="chevron" :size="18" /> وحداتي</RouterLink>
    <p v-if="loading" class="muted">جارٍ التحميل…</p>
    <div v-else-if="notFound" class="card empty">
      <h1>الوحدة غير موجودة</h1>
      <p class="muted">ربما حُذفت، أو أنها ليست من وحداتك.</p>
      <RouterLink :to="{ name: 'sessions' }" class="btn btn-green">العودة إلى وحداتي</RouterLink>
    </div>

    <form v-else class="editor" @submit.prevent="save" novalidate>
      <header class="page-head">
        <h1>{{ id ? 'تعديل الوحدة' : 'وحدة جديدة' }}</h1>
        <div class="head-actions">
          <RouterLink v-if="id && !dirty" :to="{ name: 'session-print', params: { id } }" class="btn btn-ghost"><Icon name="print" :size="18" /> طباعة</RouterLink>
          <button class="btn btn-primary" :disabled="busy">{{ busy ? 'جارٍ الحفظ…' : 'حفظ الوحدة' }}</button>
        </div>
      </header>
      <p v-if="saved" class="alert alert-info" role="status">حُفظت الوحدة.</p>
      <p v-if="error" class="alert alert-error" role="alert">{{ error }}</p>

      <section class="card meta">
        <div class="field title">
          <label for="s-title">عنوان الوحدة</label>
          <input
            id="s-title" ref="titleInput" v-model="form.title" class="input" :class="{ invalid: titleError }" maxlength="120" required
            :aria-invalid="titleError" :aria-describedby="titleError ? 's-title-err' : undefined" @input="clearTitleError"
          />
          <small v-if="titleError" id="s-title-err" class="err">اكتب عنوانًا للوحدة.</small>
        </div>
        <div class="field">
          <label for="s-amin">الفئة من</label>
          <select id="s-amin" v-model="form.age_min" class="input ltr">
            <option :value="null">—</option>
            <option v-for="a in AGES" :key="a" :value="a">U{{ a }}</option>
          </select>
        </div>
        <div class="field">
          <label for="s-amax">إلى</label>
          <select id="s-amax" v-model="form.age_max" class="input ltr">
            <option :value="null">—</option>
            <option v-for="a in AGES" :key="a" :value="a">U{{ a }}</option>
          </select>
        </div>
        <div class="field">
          <label for="s-date">التاريخ (اختياري)</label>
          <input id="s-date" v-model="form.session_date" type="date" class="input" />
        </div>
        <div class="field notes">
          <label for="s-notes">ملاحظات المدرب (اختياري)</label>
          <textarea id="s-notes" v-model="form.notes" class="input" rows="2" maxlength="2000"></textarea>
          <small>{{ NO_PLAYER_DATA }}</small>
        </div>
      </section>

      <div class="total" aria-live="polite">
        المجموع: <b>{{ minutesText(total) }}</b>، {{ partsCount(rows.length) }}
        <span v-if="form.age_min" class="u chip-age">{{ ageRange(form.age_min, form.age_max ?? form.age_min) }}</span>
      </div>

      <section v-for="p in PHASES" :key="p.key" class="card phase" :aria-labelledby="`ph-${p.key}`">
        <div class="phase-head">
          <h2 :id="`ph-${p.key}`">{{ p.label }}</h2>
          <span class="muted">{{ minutesText(totalMinutes(byPhase(p.key))) }}</span>
        </div>
        <ol class="items">
          <li v-for="r in byPhase(p.key)" :key="r.key" class="item">
            <div class="item-main">
              <template v-if="r.drill_id">
                <RouterLink :to="{ name: 'drill', params: { number: drillMap.get(r.drill_id)?.number ?? 0 } }" class="item-title" target="_blank">
                  {{ itemTitle(r, drillMap) }}
                </RouterLink>
                <StatusBadge v-if="drillMap.get(r.drill_id)" :status="drillMap.get(r.drill_id)!.status" />
              </template>
              <template v-else>
                <label class="sr-only" :for="`ct-${r.key}`">عنوان النشاط</label>
                <input :id="`ct-${r.key}`" v-model="r.custom_title" class="input small-input" maxlength="120" placeholder="نشاط حر، مثل: مباراة ختامية" />
              </template>
            </div>
            <div class="item-ctl">
              <label class="mins">
                <span class="sr-only">المدة بالدقائق</span>
                <input :value="arNum(r.minutes || '')" @input="setMinutes(r, $event)" type="text" inputmode="numeric" maxlength="3" class="input mins-input" />
                <span>د</span>
              </label>
              <button type="button" class="icon" :disabled="!canMove(r, -1)" @click="move(r, -1)" aria-label="تحريك للأعلى" title="تحريك للأعلى"><Icon name="up" :size="18" /></button>
              <button type="button" class="icon" :disabled="!canMove(r, 1)" @click="move(r, 1)" aria-label="تحريك للأسفل" title="تحريك للأسفل"><Icon name="down" :size="18" /></button>
              <button type="button" class="icon danger" @click="removeRow(r)" aria-label="حذف من الوحدة" title="حذف"><Icon name="close" :size="18" /></button>
            </div>
          </li>
        </ol>
        <p v-if="!byPhase(p.key).length" class="muted empty-phase">لا يوجد شيء في {{ p.label }} بعد.</p>
        <div class="phase-add">
          <button type="button" class="btn btn-ghost" @click="openPicker(p.key)"><Icon name="plus" :size="18" /> تمرين من المكتبة</button>
          <button type="button" class="btn btn-text" @click="addCustom(p.key)"><Icon name="plus" :size="18" /> نشاط حر</button>
        </div>
      </section>

      <div class="bottom-save">
        <button class="btn btn-primary btn-block" :disabled="busy">{{ busy ? 'جارٍ الحفظ…' : 'حفظ الوحدة' }}</button>
      </div>
    </form>

    <dialog ref="picker" class="picker" aria-labelledby="pk-title">
      <div class="pk-head">
        <h2 id="pk-title">أضف تمرينًا إلى {{ PHASES.find((p) => p.key === pickPhase)?.label }}</h2>
        <button type="button" class="icon" @click="picker?.close()" aria-label="إغلاق"><Icon name="close" /></button>
      </div>
      <label class="sr-only" for="pk-q">ابحث</label>
      <input id="pk-q" v-model="pickQ" type="search" class="input" placeholder="ابحث باسم التمرين…" />
      <ul class="pk-list">
        <li v-for="d in pickList" :key="d.id">
          <button type="button" class="pk-item" @click="pick(d)">
            <span class="pk-pitch"><DrillDiagram :kind="d.diagram_kind" :label="''" :size="44" /></span>
            <span class="pk-text">
              <b>{{ d.title }}</b>
              <span class="muted"><span class="u">{{ ageRange(d.age_min, d.age_max) }}</span>، {{ d.duration_text }}</span>
            </span>
          </button>
        </li>
        <li v-if="!pickList.length" class="muted">لا نتائج.</li>
      </ul>
    </dialog>
  </div>
</template>

<style scoped>
.page { display: flex; flex-direction: column; gap: 16px; max-width: 980px; margin: 0 auto; }
.back { display: inline-flex; align-items: center; gap: 4px; font-weight: 700; align-self: flex-start; }
.back :deep(svg) { transform: scaleX(-1); }
.empty { padding: 28px; display: flex; flex-direction: column; gap: 10px; align-items: flex-start; }
.editor { display: flex; flex-direction: column; gap: 16px; }
.page-head { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
h1 { font-size: clamp(24px, 3vw, 30px); }
.head-actions { display: flex; gap: 8px; }
.head-actions .btn { display: inline-flex; gap: 6px; align-items: center; }
.meta { padding: 18px 20px; display: grid; grid-template-columns: 2fr 1fr 1fr 1.3fr; gap: 14px; }
.notes { grid-column: 1 / -1; }
.notes textarea { min-height: 64px; }
.total { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 15px; }
.chip-age { font-size: 12px; color: var(--g); background: var(--mintl); padding: 2px 8px; border-radius: 6px; }
.phase { padding: 16px 18px; display: flex; flex-direction: column; gap: 10px; }
.phase-head { display: flex; justify-content: space-between; align-items: baseline; }
.phase-head h2 { font-size: 18px; }
.items { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; counter-reset: it; }
.item { display: flex; align-items: center; gap: 10px; padding: 8px 10px; background: var(--light); border-radius: 12px; flex-wrap: wrap; }
.item::before { counter-increment: it; content: counter(it, arabic-indic); font-weight: 800; color: var(--g); width: 18px; text-align: center; }
.item-main { flex: 1; min-width: 180px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.item-title { font-weight: 700; color: var(--ink); }
.item-title:hover { color: var(--g); }
.small-input { height: 42px; }
.item-ctl { display: flex; align-items: center; gap: 4px; }
.mins { display: flex; align-items: center; gap: 4px; font-weight: 700; margin-inline-end: 6px; }
.mins-input { width: 72px; height: 42px; text-align: center; padding: 0 6px; }
.icon { width: 40px; height: 40px; border-radius: 10px; border: 1px solid var(--line); background: #fff; display: grid; place-items: center; color: var(--ink); cursor: pointer; }
.icon:disabled { opacity: .35; cursor: default; }
.icon:not(:disabled):hover { border-color: var(--g); color: var(--g); }
.icon.danger:hover { border-color: var(--danger); color: var(--danger); }
.empty-phase { font-size: 14px; }
.phase-add { display: flex; gap: 6px; flex-wrap: wrap; }
.phase-add .btn { display: inline-flex; align-items: center; gap: 6px; }
.bottom-save { position: sticky; bottom: 16px; z-index: 5; }
.bottom-save .btn { box-shadow: 0 6px 20px rgb(11 31 21 / 22%); }
.invalid { border-color: var(--danger); outline: 2px solid rgb(180 35 24 / 25%); }
.err { color: var(--danger) !important; font-weight: 700 !important; }

.picker { width: min(560px, calc(100vw - 24px)); max-height: min(640px, calc(100dvh - 40px)); border: 0; border-radius: 18px; padding: 18px; box-shadow: 0 20px 60px rgb(0 0 0 / 25%); }
.picker[open] { display: flex; flex-direction: column; gap: 12px; }
.picker::backdrop { background: rgb(11 31 21 / 45%); }
.picker #pk-q, .pk-head { flex-shrink: 0; }
.pk-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.pk-head h2 { font-size: 18px; }
.pk-list { list-style: none; margin: 0; padding: 0; overflow-y: auto; display: flex; flex-direction: column; gap: 6px; }
.pk-item { width: 100%; display: flex; gap: 10px; align-items: center; text-align: start; background: #fff; border: 1px solid var(--line); border-radius: 12px; padding: 8px; cursor: pointer; }
.pk-item:hover, .pk-item:focus-visible { border-color: var(--g); background: var(--mintl); }
.pk-pitch { flex-shrink: 0; display: flex; }
.pk-text { display: flex; flex-direction: column; font-size: 14px; }
.pk-text b { font-size: 15px; }

/* على الجهاز اللوحي والجوال: زر الحفظ أسفل الشاشة فقط، فوق شريط التنقل السفلي. */
@media (max-width: 1180px) {
  .head-actions .btn-primary { display: none; }
}
@media (max-width: 860px) {
  .bottom-save { bottom: calc(76px + env(safe-area-inset-bottom)); }
}
@media (max-width: 760px) {
  .meta { grid-template-columns: 1fr 1fr; }
  .title { grid-column: 1 / -1; }
  .head-actions .btn-primary { display: none; }
  .item-ctl { width: 100%; justify-content: flex-end; }
}
</style>
