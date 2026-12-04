<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import DrillCard from '../components/DrillCard.vue'
import Icon from '../components/Icon.vue'
import { backend } from '../lib'
import { AGES, GOALS, POSITIONS, arNum, drillCount, goalLabel, positionLabel } from '../lib/labels'
import type { Drill } from '../lib/types'

const route = useRoute()
const router = useRouter()
const drills = ref<Drill[]>([])
const loading = ref(true)
const error = ref('')
const panelOpen = ref(false)

const list = (v: unknown) => (typeof v === 'string' && v ? v.split(',') : [])
const num = (v: unknown) => (typeof v === 'string' && /^\d+$/.test(v) ? Number(v) : null)

// الحالة مأخوذة من الرابط حتى يمكن مشاركته والرجوع إليه.
const q = ref(typeof route.query.q === 'string' ? route.query.q : '')
const age = ref<number | null>(num(route.query.age))
const pos = ref<string[]>(list(route.query.pos))
const goal = ref<string[]>(list(route.query.goal))
const players = ref<number | null>(num(route.query.players))

watch([q, age, pos, goal, players], () => {
  const query: Record<string, string> = {}
  if (q.value.trim()) query.q = q.value.trim()
  if (age.value) query.age = String(age.value)
  if (pos.value.length) query.pos = pos.value.join(',')
  if (goal.value.length) query.goal = goal.value.join(',')
  if (players.value) query.players = String(players.value)
  router.replace({ query })
}, { deep: true })

onMounted(async () => {
  try {
    drills.value = await backend.listDrills()
  } catch {
    error.value = 'تعذّر تحميل التمارين. حاول تحديث الصفحة.'
  } finally {
    loading.value = false
  }
})

const norm = (s: string) => s.replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase()

const results = computed(() => {
  const term = norm(q.value.trim())
  return drills.value.filter((d) => {
    if (age.value && (age.value < d.age_min || age.value > d.age_max)) return false
    if (pos.value.length && !pos.value.some((p) => d.positions.includes(p))) return false
    if (goal.value.length && !goal.value.some((g) => d.goals.includes(g))) return false
    if (players.value && (players.value < d.players_min || players.value > d.players_max)) return false
    if (term) {
      const hay = norm([d.title, ...d.positions.map(positionLabel), ...d.goals.map(goalLabel), ...d.coaching_points, ...d.setup].join(' '))
      if (!term.split(/\s+/).every((w) => hay.includes(w))) return false
    }
    return true
  })
})

const toggle = (arr: string[], k: string) => {
  const i = arr.indexOf(k)
  i >= 0 ? arr.splice(i, 1) : arr.push(k)
}
const active = computed(() => [
  ...(age.value ? [{ label: `U${age.value}`, clear: () => (age.value = null) }] : []),
  ...pos.value.map((k) => ({ label: positionLabel(k), clear: () => toggle(pos.value, k) })),
  ...goal.value.map((k) => ({ label: goalLabel(k), clear: () => toggle(goal.value, k) })),
  ...(players.value ? [{ label: `${arNum(players.value)} لاعبين`, clear: () => (players.value = null) }] : []),
])
function clearAll() {
  age.value = players.value = null
  pos.value = []
  goal.value = []
  q.value = ''
}
const title = computed(() => {
  const parts = [...pos.value.map(positionLabel), ...goal.value.map(goalLabel)]
  return parts.length ? parts.join(' · ') : 'كل التمارين'
})
function setPlayers(e: Event) {
  const v = Number((e.target as HTMLInputElement).value)
  players.value = Number.isFinite(v) && v >= 1 && v <= 30 ? v : null
}
</script>

<template>
  <div class="lib">
    <aside class="filters card" :class="{ open: panelOpen }" aria-label="المرشحات">
      <div class="f-head">
        <h2>المرشحات</h2>
        <button type="button" class="btn-text btn" @click="clearAll">مسح الكل</button>
        <button type="button" class="close btn-text btn" @click="panelOpen = false" aria-label="إغلاق المرشحات"><Icon name="close" /></button>
      </div>

      <fieldset>
        <legend>الفئة العمرية</legend>
        <div class="ages">
          <button v-for="a in AGES" :key="a" type="button" class="age-chip u" :aria-pressed="age === a" @click="age = age === a ? null : a">U{{ a }}</button>
        </div>
      </fieldset>

      <fieldset>
        <legend>المركز</legend>
        <label v-for="p in POSITIONS" :key="p.key" class="check">
          <input type="checkbox" :checked="pos.includes(p.key)" @change="toggle(pos, p.key)" />
          <span>{{ p.label }}</span>
          <span class="n">{{ arNum(drills.filter((d) => d.positions.includes(p.key)).length) }}</span>
        </label>
      </fieldset>

      <fieldset>
        <legend>الهدف</legend>
        <label v-for="g in GOALS" :key="g.key" class="check">
          <input type="checkbox" :checked="goal.includes(g.key)" @change="toggle(goal, g.key)" />
          <span>{{ g.label }}</span>
          <span class="n">{{ arNum(drills.filter((d) => d.goals.includes(g.key)).length) }}</span>
        </label>
      </fieldset>

      <fieldset>
        <legend><label for="players">عدد لاعبيك</label></legend>
        <input id="players" class="input" type="number" min="1" max="30" inputmode="numeric" :value="players ?? ''" placeholder="مثال: ١٠" @input="setPlayers" />
      </fieldset>

      <button type="button" class="btn btn-green btn-block show-results" @click="panelOpen = false">اعرض النتائج ({{ arNum(results.length) }})</button>
    </aside>
    <div v-if="panelOpen" class="scrim" @click="panelOpen = false" />

    <section class="results">
      <div class="bar">
        <label class="search">
          <Icon name="search" />
          <span class="sr-only">ابحث في المكتبة</span>
          <input v-model="q" type="search" placeholder="ابحث عن تمرين، هدف، أو مهارة…" />
        </label>
        <button type="button" class="btn btn-primary filter-btn" @click="panelOpen = true" :aria-expanded="panelOpen">
          <Icon name="filter" /> المرشحات <span v-if="active.length" class="badge-n">{{ arNum(active.length) }}</span>
        </button>
      </div>

      <div v-if="active.length" class="active">
        <button v-for="a in active" :key="a.label" type="button" class="chip on" @click="a.clear" :aria-label="`إزالة مرشح ${a.label}`">
          {{ a.label }} <Icon name="close" :size="14" />
        </button>
      </div>

      <div class="head">
        <h1>{{ title }} <span v-if="age" class="u green">U{{ age }}</span></h1>
        <span class="muted">{{ loading ? 'جارٍ التحميل…' : drillCount(results.length) }}</span>
      </div>

      <p v-if="error" class="alert alert-error" role="alert">{{ error }}</p>
      <p class="alert alert-warn small-note">كل التمارين في هذه النسخة <b>بانتظار المراجعة</b> من مدرب مؤهل، ورسومها أصلية من إعداد SPACE++.</p>

      <div v-if="!loading && results.length" class="grid">
        <DrillCard v-for="d in results" :key="d.id" :drill="d" />
      </div>
      <div v-else-if="!loading && !error" class="empty card">
        <h2>لا توجد تمارين بهذه المرشحات</h2>
        <p class="muted">جرّب إزالة بعض المرشحات أو تغيير الفئة العمرية.</p>
        <button type="button" class="btn btn-ghost" @click="clearAll">مسح المرشحات</button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.lib { display: flex; gap: 28px; align-items: flex-start; }
.filters { width: 290px; flex-shrink: 0; padding: 4px 20px 20px; position: sticky; top: 92px; max-height: calc(100dvh - 116px); overflow: auto; }
.f-head { display: flex; align-items: center; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid var(--line); }
.f-head h2 { font-size: 18px; }
.f-head .btn-text { color: var(--otxt); font-size: 14px; }
.close, .show-results { display: none !important; }
fieldset { min-inline-size: 0; min-width: 0; border: 0; border-bottom: 1px solid var(--line); margin: 0; padding: 16px 0; display: flex; flex-direction: column; gap: 2px; }
legend { font-family: var(--hf); font-weight: 700; font-size: 15px; color: var(--g); padding: 0; margin-bottom: 8px; float: right; width: 100%; }
.ages { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 6px; }
.age-chip { height: 36px; padding: 0; min-width: 0; border-radius: 8px; border: 1px solid var(--line); background: #fff; font-size: 13px; color: var(--ink); }
.age-chip[aria-pressed='true'] { background: var(--g); border-color: var(--g); color: #fff; }
.check { display: flex; align-items: center; gap: 10px; min-height: 40px; font-size: 15px; cursor: pointer; }
.check input { width: 18px; height: 18px; accent-color: var(--g); margin: 0; }
.check .n { margin-inline-start: auto; font-size: 13px; color: var(--muted); }
.results { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 16px; }
.bar { display: flex; gap: 12px; }
.search { flex: 1; min-width: 0; display: flex; align-items: center; gap: 10px; height: 52px; background: #fff; border: 1px solid var(--line); border-radius: 12px; padding: 0 14px; color: var(--muted); }
.search:focus-within { border-color: var(--g); }
.search input { flex: 1; min-width: 0; width: 100%; border: 0; height: 100%; font-size: 16px; color: var(--ink); background: transparent; }
.search input:focus { outline: none; }
.filter-btn { display: none; }
.badge-n { background: var(--ink); color: #fff; border-radius: 999px; font-size: 12px; padding: 0 7px; }
.active { display: flex; flex-wrap: wrap; gap: 8px; }
.head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
.head h1 { font-size: clamp(20px, 2.4vw, 26px); }
.green { color: var(--g); }
.small-note { font-size: 14px; }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 18px; }
.empty { padding: 32px; display: flex; flex-direction: column; gap: 10px; align-items: flex-start; }
.scrim { display: none; }

@media (max-width: 860px) {
  .lib { display: block; }
  .filter-btn { display: inline-flex; }
  .filters {
    position: fixed; inset: auto 0 0 0; top: auto; width: auto; max-height: 85dvh; z-index: 40;
    border-radius: 20px 20px 0 0; transform: translateY(105%); visibility: hidden; transition: transform .2s ease, visibility .2s; padding-bottom: calc(20px + env(safe-area-inset-bottom));
  }
  .filters.open { transform: none; visibility: visible; }
  .close, .show-results { display: inline-flex !important; }
  .show-results { margin-top: 16px; }
  .scrim { display: block; position: fixed; inset: 0; background: rgb(11 31 21 / 45%); z-index: 30; }
  .ages { grid-template-columns: repeat(6, minmax(0, 1fr)); }
  .grid { grid-template-columns: 1fr; gap: 12px; }
}
</style>
