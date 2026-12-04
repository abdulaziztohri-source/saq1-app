<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import Icon from '../components/Icon.vue'
import { backend } from '../lib'
import { GOALS, POSITIONS, ageRange, arNum, dateText, drillCount, minutesText, partsCount } from '../lib/labels'
import type { Drill, SessionTemplate, TrainingSession } from '../lib/types'
import { loadDrills, loadTemplates } from '../lib/content'
import { nextSession, totalMinutes } from '../lib/sessions'

const router = useRouter()
const route = useRoute()
const q = ref('')
const drills = ref<Drill[]>([])
const templates = ref<SessionTemplate[]>([])
const next = ref<TrainingSession | null>(null)
const loading = ref(true)
const error = ref('')

onMounted(async () => {
  try {
    ;[drills.value, templates.value] = await Promise.all([loadDrills(), loadTemplates()])
    next.value = nextSession(await backend.listSessions())
  } catch {
    error.value = 'تعذّر تحميل المحتوى. حاول تحديث الصفحة.'
  } finally {
    loading.value = false
  }
})

const countPos = (k: string) => drills.value.filter((d) => d.positions.includes(k)).length
const countGoal = (k: string) => drills.value.filter((d) => d.goals.includes(k)).length
function search() {
  router.push({ name: 'library', query: q.value.trim() ? { q: q.value.trim() } : {} })
}
</script>

<template>
  <div class="home">
    <p v-if="route.query.denied" class="alert alert-warn" role="alert">لوحة الإدارة متاحة للمدير فقط.</p>

    <section class="hero">
      <div>
        <h1>أهلًا بك يا كوتش</h1>
        <p>ابحث عن تمرين لحصتك القادمة، حسب المركز أو الهدف أو الفئة العمرية.</p>
      </div>
      <form class="search" role="search" @submit.prevent="search">
        <Icon name="search" />
        <label class="sr-only" for="home-q">ابحث في المكتبة</label>
        <input id="home-q" v-model="q" type="search" placeholder="ابحث عن تمرين، هدف، أو مهارة…" />
        <button class="btn btn-primary">بحث</button>
      </form>
    </section>

    <p v-if="error" class="alert alert-error" role="alert">{{ error }}</p>

    <section class="next card">
      <div>
        <span class="eyebrow">وحدتك القادمة</span>
        <template v-if="next">
          <h2>{{ next.title }}</h2>
          <p class="muted">
            <span v-if="next.session_date">{{ dateText(next.session_date) }} ، </span>
            <template v-if="next.age_min"><span class="u">{{ ageRange(next.age_min, next.age_max ?? next.age_min) }}</span>، </template>
            {{ minutesText(totalMinutes(next.items)) }}
          </p>
        </template>
        <template v-else>
          <h2>لا توجد وحدات بعد</h2>
          <p class="muted">ابدأ وحدة من المكتبة، أو من أحد القوالب الجاهزة.</p>
        </template>
      </div>
      <div class="next-actions">
        <RouterLink v-if="next" :to="{ name: 'session-edit', params: { id: next.id } }" class="btn btn-primary">افتح الوحدة</RouterLink>
        <RouterLink :to="{ name: 'session-new' }" :class="next ? 'btn btn-ghost-dark' : 'btn btn-primary'">وحدة جديدة</RouterLink>
      </div>
    </section>

    <section>
      <h2 class="sec">حسب المركز</h2>
      <div class="pos-grid">
        <RouterLink v-for="p in POSITIONS" :key="p.key" :to="{ name: 'library', query: { pos: p.key } }" class="pos card">
          <span class="pos-ico"><Icon :name="p.key" :size="26" /></span>
          <b>{{ p.label }}</b>
          <span class="muted small" v-if="!loading">{{ drillCount(countPos(p.key)) }}</span>
        </RouterLink>
      </div>
    </section>

    <section>
      <h2 class="sec">حسب الهدف</h2>
      <div class="goals">
        <RouterLink v-for="g in GOALS" :key="g.key" :to="{ name: 'library', query: { goal: g.key } }" class="chip">
          {{ g.label }} <span class="count" v-if="!loading">{{ arNum(countGoal(g.key)) }}</span>
        </RouterLink>
      </div>
    </section>

    <section>
      <div class="sec-row">
        <h2 class="sec">قوالب جاهزة</h2>
        <RouterLink :to="{ name: 'templates' }">كل القوالب</RouterLink>
      </div>
      <div class="tpl-grid">
        <RouterLink v-for="t in templates" :key="t.id" :to="{ name: 'templates', params: { id: t.id } }" class="tpl card">
          <span class="u age">{{ ageRange(t.age_min, t.age_max) }}</span>
          <b>{{ t.title }}</b>
          <span class="muted small">{{ minutesText(t.duration_min) }}، {{ partsCount(t.phases.reduce((n, p) => n + p.items.length, 0)) }}</span>
        </RouterLink>
        <p v-if="loading" class="muted">جارٍ التحميل…</p>
      </div>
    </section>
  </div>
</template>

<style scoped>
.home { display: flex; flex-direction: column; gap: 28px; }
.hero { background: var(--g); color: #fff; border-radius: 20px; padding: clamp(20px, 3vw, 36px); display: flex; flex-direction: column; gap: 18px; }
.hero h1 { font-size: clamp(24px, 3vw, 32px); }
.hero p { color: var(--mintl); }
.search { display: flex; align-items: center; gap: 10px; background: #fff; color: var(--muted); border-radius: 14px; padding: 6px 6px 6px 6px; padding-inline-start: 14px; max-width: 720px; }
.search input { flex: 1; min-width: 0; border: 0; height: 44px; font-size: 16px; color: var(--ink); background: transparent; }
.search input:focus { outline: none; }
.search .btn { min-height: 44px; }
.next { background: var(--dark); border: 0; color: #fff; padding: 22px 24px; display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.next .muted { color: var(--mint); }
.next-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.btn-ghost-dark { border: 1px solid var(--mint); color: #fff; background: transparent; }
.btn-ghost-dark:hover { background: var(--g); color: #fff; }
.eyebrow { font-size: 13px; color: var(--mint); }
.next h2 { font-size: 20px; }
.sec { font-size: 20px; margin-bottom: 12px; }
.sec-row { display: flex; align-items: baseline; justify-content: space-between; }
.pos-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }
.pos { padding: 18px; display: flex; flex-direction: column; gap: 6px; color: var(--ink); }
.pos:hover { border-color: var(--g); color: var(--ink); }
.pos-ico { width: 48px; height: 48px; border-radius: 12px; background: var(--mintl); color: var(--g); display: grid; place-items: center; }
.small { font-size: 14px; }
.goals { display: flex; flex-wrap: wrap; gap: 8px; }
.count { font-size: 12px; color: var(--otxt); background: var(--orl); border-radius: 999px; padding: 0 7px; }
.tpl-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }
.tpl { padding: 16px 18px; display: flex; flex-direction: column; gap: 4px; color: var(--ink); }
.tpl:hover { border-color: var(--g); color: var(--ink); }
.tpl .age { align-self: flex-start; font-size: 12px; color: var(--g); background: var(--mintl); padding: 2px 8px; border-radius: 6px; }
@media (max-width: 860px) {
  .pos-grid { grid-template-columns: repeat(2, 1fr); }
  .tpl-grid { grid-template-columns: 1fr; }
  .search .btn { display: none; }
}
</style>
