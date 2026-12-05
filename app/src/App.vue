<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AppShell from './components/AppShell.vue'
import { backend } from './lib'

const route = useRoute()
const bare = computed(() => route.meta.public === true || route.meta.bare === true)
</script>

<template>
  <div v-if="backend.mode === 'demo'" class="demo-bar" role="status">
    <b>وضع التجربة المحلي — ليس آمنًا للنشر.</b>
    البيانات محفوظة في هذا المتصفح فقط ودون أي حماية حقيقية. لا تنشر الموقع بهذا الوضع، واربط Supabase لتفعيل الدعوات والصلاحيات.
  </div>
  <RouterView v-if="bare" />
  <AppShell v-else>
    <RouterView />
  </AppShell>
</template>

<style>
.demo-bar { background: var(--ink); color: #fff; font-size: 13px; text-align: center; padding: 6px 12px; }
</style>
