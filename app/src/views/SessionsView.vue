<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import Icon from '../components/Icon.vue'
import { backend } from '../lib'
import { BackendError } from '../lib/backend'
import { ageRange, dateText, minutesText, partsCount } from '../lib/labels'
import { totalMinutes } from '../lib/sessions'
import type { TrainingSession } from '../lib/types'

const router = useRouter()
const sessions = ref<TrainingSession[]>([])
const loading = ref(true)
const error = ref('')
const busy = ref<string | null>(null)
const confirmDelete = ref<string | null>(null)

async function load() {
  try {
    sessions.value = await backend.listSessions()
  } catch {
    error.value = 'تعذّر تحميل وحداتك. حاول تحديث الصفحة.'
  } finally {
    loading.value = false
  }
}
onMounted(load)

async function duplicate(s: TrainingSession) {
  busy.value = s.id
  error.value = ''
  try {
    const id = await backend.duplicateSession(s.id)
    router.push({ name: 'session-edit', params: { id } })
  } catch (e) {
    error.value = e instanceof BackendError && e.code === 'limit' ? 'وصلت إلى الحد الأقصى للوحدات (٢٠٠).' : 'تعذّر النسخ.'
  } finally {
    busy.value = null
  }
}
async function remove(s: TrainingSession) {
  busy.value = s.id
  error.value = ''
  try {
    await backend.deleteSession(s.id)
    sessions.value = sessions.value.filter((x) => x.id !== s.id)
  } catch {
    error.value = 'تعذّر الحذف.'
  } finally {
    busy.value = null
    confirmDelete.value = null
  }
}
const sorted = computed(() => sessions.value)
</script>

<template>
  <div class="page">
    <header class="page-head">
      <div>
        <h1>وحداتي</h1>
        <p class="muted">وحداتك التدريبية خاصة بك، ولا يراها غيرك.</p>
      </div>
      <div class="head-actions">
        <RouterLink :to="{ name: 'templates' }" class="btn btn-ghost">من قالب جاهز</RouterLink>
        <RouterLink :to="{ name: 'session-new' }" class="btn btn-primary">وحدة جديدة</RouterLink>
      </div>
    </header>

    <p v-if="error" class="alert alert-error" role="alert">{{ error }}</p>
    <p v-if="loading" class="muted">جارٍ التحميل…</p>

    <div v-else-if="!sorted.length" class="card empty">
      <h2>لا توجد وحدات بعد</h2>
      <p class="muted">ابدأ وحدة فارغة واختر تمارينها من المكتبة، أو ابدأ من أحد القوالب الستة ثم عدّله.</p>
      <div class="head-actions">
        <RouterLink :to="{ name: 'session-new' }" class="btn btn-primary">وحدة جديدة</RouterLink>
        <RouterLink :to="{ name: 'templates' }" class="btn btn-ghost">تصفّح القوالب</RouterLink>
      </div>
    </div>

    <ul v-else class="list">
      <li v-for="s in sorted" :key="s.id" class="card row">
        <RouterLink :to="{ name: 'session-edit', params: { id: s.id } }" class="main-link">
          <b>{{ s.title }}</b>
          <span class="muted small">
            <span v-if="s.age_min" class="u">{{ ageRange(s.age_min, s.age_max ?? s.age_min) }}</span>
            <span v-if="s.session_date">، {{ dateText(s.session_date) }}</span>
           ، {{ minutesText(totalMinutes(s.items)) }}، {{ partsCount(s.items.length) }}
          </span>
        </RouterLink>
        <div class="row-actions" v-if="confirmDelete !== s.id">
          <RouterLink :to="{ name: 'session-print', params: { id: s.id } }" class="btn btn-text" title="طباعة"><Icon name="print" :size="18" /> طباعة</RouterLink>
          <button type="button" class="btn btn-text" :disabled="busy === s.id" @click="duplicate(s)"><Icon name="copy" :size="18" /> نسخ</button>
          <button type="button" class="btn btn-text danger" :disabled="busy === s.id" @click="confirmDelete = s.id"><Icon name="trash" :size="18" /> حذف</button>
        </div>
        <div class="row-actions confirm" v-else role="group" aria-label="تأكيد الحذف">
          <span>حذف «{{ s.title }}» نهائيًا؟</span>
          <button type="button" class="btn btn-text danger" :disabled="busy === s.id" @click="remove(s)">نعم، احذف</button>
          <button type="button" class="btn btn-text" @click="confirmDelete = null">إلغاء</button>
        </div>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.page { display: flex; flex-direction: column; gap: 16px; max-width: 980px; margin: 0 auto; }
.page-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; flex-wrap: wrap; }
h1 { font-size: clamp(24px, 3vw, 30px); }
.head-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.empty { padding: 28px; display: flex; flex-direction: column; gap: 10px; align-items: flex-start; }
.list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
.row { display: flex; align-items: center; gap: 12px; padding: 14px 18px; flex-wrap: wrap; }
.main-link { flex: 1; min-width: 220px; display: flex; flex-direction: column; color: var(--ink); }
.main-link:hover b { color: var(--g); text-decoration: underline; }
.small { font-size: 14px; }
.row-actions { display: flex; align-items: center; gap: 2px; flex-wrap: wrap; }
.row-actions .btn { display: inline-flex; gap: 4px; align-items: center; }
.danger { color: var(--danger); }
.confirm span { font-weight: 700; margin-inline-end: 6px; }
</style>
