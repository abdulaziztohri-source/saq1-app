<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import AppLogo from '../components/AppLogo.vue'
import DrillDiagram from '../components/DrillDiagram.vue'
import StatusBadge from '../components/StatusBadge.vue'
import { backend } from '../lib'
import { loadDrills } from '../lib/content'
import { PHASES, ageRange, arNum, dateText, minutesText, partsCount } from '../lib/labels'
import { itemTitle, totalMinutes } from '../lib/sessions'
import type { Drill, TrainingSession } from '../lib/types'

// صفحة طباعة بلا قوائم. «حفظ PDF» يتم من نافذة الطباعة في المتصفح.
const route = useRoute()
const session = ref<TrainingSession | null>(null)
const drills = ref<Drill[]>([])
const loading = ref(true)
const error = ref('')
onMounted(async () => {
  try {
    ;[session.value, drills.value] = await Promise.all([backend.getSession(String(route.params.id)), loadDrills()])
    if (session.value) document.title = `${session.value.title} — SPACE++`
  } catch {
    error.value = 'تعذّر التحميل.'
  } finally {
    loading.value = false
  }
})
const drillMap = computed(() => new Map(drills.value.map((d) => [d.id, d])))
const phases = computed(() =>
  PHASES.map((p) => ({ ...p, items: session.value?.items.filter((i) => i.phase === p.key) ?? [] })).filter((p) => p.items.length),
)
const print = () => window.print()
</script>

<template>
  <div class="print-page">
    <div class="toolbar no-print">
      <RouterLink :to="session ? { name: 'session-edit', params: { id: session.id } } : { name: 'sessions' }" class="btn btn-ghost">رجوع</RouterLink>
      <button type="button" class="btn btn-primary" :disabled="!session" @click="print">طباعة أو حفظ PDF</button>
      <span class="muted tip">لحفظ PDF اختر «حفظ بتنسيق PDF» من نافذة الطباعة.</span>
    </div>

    <p v-if="loading" class="muted">جارٍ التحميل…</p>
    <p v-else-if="error" class="alert alert-error">{{ error }}</p>
    <p v-else-if="!session" class="alert alert-warn">الوحدة غير موجودة، أو أنها ليست من وحداتك.</p>

    <article v-else class="sheet">
      <header class="sheet-head">
        <div>
          <h1>{{ session.title }}</h1>
          <p>
            <template v-if="session.age_min"><span class="u">{{ ageRange(session.age_min, session.age_max ?? session.age_min) }}</span>، </template>
            <span v-if="session.session_date">{{ dateText(session.session_date) }} ، </span>
            {{ minutesText(totalMinutes(session.items)) }}، {{ partsCount(session.items.length) }}
          </p>
        </div>
        <AppLogo :size="30" class="logo" />
      </header>

      <p v-if="session.notes" class="notes"><b>ملاحظات المدرب:</b> {{ session.notes }}</p>

      <section v-for="p in phases" :key="p.key" class="phase">
        <h2>{{ p.label }} <span>{{ minutesText(totalMinutes(p.items)) }}</span></h2>
        <div v-for="(it, i) in p.items" :key="i" class="item">
          <div class="item-head">
            <h3>{{ arNum(i + 1) }}. {{ itemTitle(it, drillMap) }}</h3>
            <span class="mins">{{ minutesText(it.minutes) }}</span>
          </div>
          <div v-if="it.drill_id && drillMap.get(it.drill_id)" class="item-body">
            <DrillDiagram :kind="drillMap.get(it.drill_id)!.diagram_kind" :label="`رسم توضيحي: ${itemTitle(it, drillMap)}`" :size="110" />
            <div class="item-text">
              <p class="facts">
                <StatusBadge :status="drillMap.get(it.drill_id)!.status" />
                {{ drillMap.get(it.drill_id)!.players_text }}، {{ drillMap.get(it.drill_id)!.area }}
              </p>
              <ul><li v-for="(s, j) in drillMap.get(it.drill_id)!.setup" :key="j">{{ s }}</li></ul>
              <p v-if="drillMap.get(it.drill_id)!.coaching_points.length" class="points">
                <b>نقاط التدريب:</b> {{ drillMap.get(it.drill_id)!.coaching_points.join('، ') }}
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer class="sheet-foot">
        SPACE++ · نسخة تجريبية. التمارين «بانتظار المراجعة» لم يراجعها مدرب مؤهل بعد؛ استخدمها بحكمك المهني.
      </footer>
    </article>
  </div>
</template>

<style scoped>
.print-page { max-width: 860px; margin: 0 auto; padding: 20px 16px 40px; display: flex; flex-direction: column; gap: 16px; }
.toolbar { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
.tip { font-size: 14px; }
.sheet { background: #fff; border: 1px solid var(--line); border-radius: 12px; padding: 28px 32px; }
.sheet-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; border-bottom: 3px solid var(--g); padding-bottom: 12px; margin-bottom: 14px; }
.sheet-head h1 { font-size: 26px; }
.logo { background: var(--g); border-radius: 8px; padding: 6px 10px; }
.notes { background: var(--light); border-radius: 8px; padding: 8px 12px; margin-bottom: 12px; white-space: pre-line; }
.phase { margin-top: 14px; }
.phase h2 { break-after: avoid; font-size: 18px; color: var(--g); border-bottom: 1px solid var(--line); padding-bottom: 4px; margin-bottom: 8px; display: flex; justify-content: space-between; }
.phase h2 span { font-size: 14px; color: var(--muted); font-weight: 500; }
.item { padding: 8px 0 12px; break-inside: avoid; break-before: auto; }
.phase h2 + .item { break-before: avoid; }
.item + .item { border-top: 1px dashed var(--line); }
.item-head { display: flex; justify-content: space-between; gap: 12px; }
.item-head h3 { font-size: 16px; }
.mins { font-weight: 700; white-space: nowrap; }
.item-body { display: flex; gap: 14px; margin-top: 6px; font-size: 14px; }
.item-body svg { flex-shrink: 0; }
.item-text ul { margin: 4px 0; padding-inline-start: 18px; }
.facts { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; color: var(--muted); }
.sheet-foot { margin-top: 20px; padding-top: 10px; border-top: 1px solid var(--line); font-size: 12px; color: var(--muted); }

@media print {
  .no-print { display: none !important; }
  .print-page { padding: 0; max-width: none; }
  .sheet { border: 0; border-radius: 0; padding: 0; }
  :global(body) { background: #fff !important; }
  :global(.demo-bar) { display: none !important; }
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
}
@page { size: A4; margin: 14mm; }
@media (max-width: 560px) { .item-body { flex-direction: column; } .sheet { padding: 18px; } }
</style>
