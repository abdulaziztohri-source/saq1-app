<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AppShell from './components/AppShell.vue'
import { backend } from './lib'

const route = useRoute()
const bare = computed(() => route.meta.public === true)
</script>

<template>
  <div v-if="backend.mode === 'demo'" class="demo-bar" role="status">
    وضع العرض المحلي: بيانات تجريبية في متصفحك فقط، دون حماية حقيقية. اربط Supabase لتفعيل الدعوات والصلاحيات.
  </div>
  <RouterView v-if="bare" />
  <AppShell v-else>
    <RouterView />
  </AppShell>
</template>

<style>
.demo-bar { background: var(--ink); color: #fff; font-size: 13px; text-align: center; padding: 6px 12px; }
</style>
