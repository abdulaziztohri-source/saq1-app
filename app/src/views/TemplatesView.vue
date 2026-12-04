<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import Icon from '../components/Icon.vue'
import { loadDrills, loadTemplates } from '../lib/content'
import { ageRange, minutesText, partsCount } from '../lib/labels'
import type { Drill, SessionTemplate } from '../lib/types'

const route = useRoute()
const templates = ref<SessionTemplate[]>([])
const drills = ref<Drill[]>([])
const loading = ref(true)
const error = ref('')
onMounted(async () => {
  try {
    ;[templates.value, drills.value] = await Promise.all([loadTemplates(), loadDrills()])
  } catch {
    error.value = 'تعذّر تحميل القوالب. حاول تحديث الصفحة.'
  } finally {
    loading.value = false
  }
})
const selected = computed(() => templates.value.find((t) => t.id === route.params.id) ?? null)
const byNumber = computed(() => new Map(drills.value.map((d) => [d.number, d])))
const parts = (t: SessionTemplate) => t.phases.reduce((n, p) => n + p.items.length, 0)
</script>

<template>
  <div class="page">
    <header>
      <h1>القوالب الجاهزة</h1>
      <p class="muted">ستة قوالب تبدأ منها وحدتك. عند الاستخدام تُنسخ إلى «وحداتي» وتعدّلها كما تريد، ولا يتغير القالب الأصلي.</p>
    </header>
    <p v-if="error" class="alert alert-error" role="alert">{{ error }}</p>
    <p v-if="loading" class="muted">جارٍ التحميل…</p>

    <div v-else class="layout" :class="{ open: selected }">
      <ul class="list">
        <li v-for="t in templates" :key="t.id">
          <RouterLink :to="{ name: 'templates', params: { id: t.id } }" class="tpl card" :class="{ on: selected?.id === t.id }" :aria-current="selected?.id === t.id ? 'true' : undefined">
            <span class="u age">{{ ageRange(t.age_min, t.age_max) }}</span>
            <b>{{ t.title }}</b>
            <span class="muted small">{{ minutesText(t.duration_min) }}، {{ partsCount(parts(t)) }}</span>
          </RouterLink>
        </li>
      </ul>

      <section v-if="selected" class="detail card" aria-live="polite">
        <RouterLink :to="{ name: 'templates' }" class="back-mobile"><Icon name="chevron" :size="18" /> كل القوالب</RouterLink>
        <div class="d-head">
          <div>
            <span class="u age">{{ ageRange(selected.age_min, selected.age_max) }}</span>
            <h2>{{ selected.title }}</h2>
            <p class="muted">{{ minutesText(selected.duration_min) }}</p>
          </div>
          <RouterLink :to="{ name: 'session-new', query: { template: selected.id } }" class="btn btn-primary">استخدم القالب</RouterLink>
        </div>
        <div v-for="p in selected.phases" :key="p.key" class="phase">
          <h3>{{ p.title }}</h3>
          <ol>
            <li v-for="(it, i) in p.items" :key="i">
              <RouterLink v-if="it.drill_number != null && byNumber.get(it.drill_number)" :to="{ name: 'drill', params: { number: it.drill_number } }">{{ it.title }}</RouterLink>
              <span v-else>{{ it.title }}</span>
              <span class="mins">{{ minutesText(it.minutes) }}</span>
            </li>
          </ol>
        </div>
      </section>
      <p v-else class="hint muted">اختر قالبًا لترى أجزاءه.</p>
    </div>
  </div>
</template>

<style scoped>
.page { display: flex; flex-direction: column; gap: 16px; max-width: 1100px; margin: 0 auto; }
h1 { font-size: clamp(24px, 3vw, 30px); }
.layout { display: grid; grid-template-columns: 340px 1fr; gap: 16px; align-items: start; }
.list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 10px; }
.tpl { padding: 14px 16px; display: flex; flex-direction: column; gap: 2px; color: var(--ink); }
.tpl:hover { border-color: var(--g); color: var(--ink); }
.tpl.on { border-color: var(--g); box-shadow: inset 4px 0 0 var(--or); }
.age { align-self: flex-start; font-size: 12px; color: var(--g); background: var(--mintl); padding: 2px 8px; border-radius: 6px; }
.small { font-size: 14px; }
.detail { padding: 20px 22px; display: flex; flex-direction: column; gap: 16px; position: sticky; top: 84px; }
.d-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; flex-wrap: wrap; }
.d-head h2 { font-size: 22px; margin-top: 4px; }
.phase h3 { font-size: 16px; color: var(--g); margin-bottom: 6px; }
.phase ol { list-style: arabic-indic; }
.phase ol { margin: 0; padding-inline-start: 22px; display: flex; flex-direction: column; gap: 6px; }
.phase li { display: flex; justify-content: space-between; gap: 12px; }
.mins { color: var(--muted); white-space: nowrap; font-size: 14px; }
.hint { padding: 24px; }
.back-mobile { display: none; }
@media (max-width: 860px) {
  .layout { grid-template-columns: 1fr; }
  .layout.open .list, .layout .hint { display: none; }
  .detail { position: static; }
  .back-mobile { display: inline-flex; align-items: center; gap: 4px; font-weight: 700; }
  .back-mobile :deep(svg) { transform: scaleX(-1); }
  .d-head .btn { width: 100%; }
}
</style>
