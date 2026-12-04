<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import AppLogo from './AppLogo.vue'
import Icon from './Icon.vue'
import { auth } from '../lib/auth'
import { backend } from '../lib'

const router = useRouter()
const nav = computed(() => [
  { to: { name: 'home' }, label: 'الرئيسية', icon: 'home', name: 'home' },
  { to: { name: 'library' }, label: 'المكتبة', icon: 'library', name: 'library' },
  { to: { name: 'sessions' }, label: 'وحداتي', icon: 'cal', name: 'sessions' },
  { to: { name: 'templates' }, label: 'القوالب', icon: 'filter', name: 'templates' },
  ...(auth.role === 'admin' ? [{ to: { name: 'admin' }, label: 'الإدارة', icon: 'shield', name: 'admin' }] : []),
])
const initial = computed(() => (auth.user?.email ?? '؟').slice(0, 1).toUpperCase())

async function logout() {
  await backend.signOut()
  router.replace({ name: 'login' })
}
</script>

<template>
  <div class="shell">
    <header class="top">
      <RouterLink :to="{ name: 'home' }" class="brand" aria-label="SPACE++ — الرئيسية"><AppLogo :size="34" /></RouterLink>
      <nav class="top-nav" aria-label="التنقل الرئيسي">
        <RouterLink v-for="n in nav" :key="n.name" :to="n.to" class="top-link">{{ n.label }}</RouterLink>
      </nav>
      <div class="top-end">
        <span class="beta">نسخة تجريبية · بدعوة</span>
        <span class="avatar" :title="auth.user?.email" aria-hidden="true">{{ initial }}</span>
        <button type="button" class="icon-btn" @click="logout" aria-label="تسجيل الخروج" title="تسجيل الخروج"><Icon name="logout" /></button>
      </div>
    </header>
    <main class="main"><slot /></main>
    <nav class="bottom-nav" aria-label="التنقل الرئيسي">
      <RouterLink v-for="n in nav" :key="n.name" :to="n.to" class="bottom-link">
        <Icon :name="n.icon" />
        <span>{{ n.label }}</span>
      </RouterLink>
    </nav>
  </div>
</template>

<style scoped>
.shell { min-height: 100dvh; display: flex; flex-direction: column; }
.top {
  position: sticky; top: 0; z-index: 20; height: 68px; background: var(--g); color: #fff;
  display: flex; align-items: center; gap: 32px; padding: 0 clamp(16px, 3vw, 40px);
}
.brand { display: flex; }
.top-nav { display: flex; gap: 24px; height: 100%; }
.top-link { color: var(--mint); font-weight: 500; display: flex; align-items: center; border-bottom: 3px solid transparent; padding-top: 3px; }
.top-link:hover { color: #fff; }
.top-link.router-link-active { color: #fff; font-weight: 800; border-bottom-color: var(--or); }
.top-end { margin-inline-start: auto; display: flex; align-items: center; gap: 12px; }
.beta { font-size: 13px; font-weight: 700; color: var(--mint); border: 1px solid var(--mint); padding: 4px 12px; border-radius: 999px; white-space: nowrap; }
.avatar { width: 38px; height: 38px; border-radius: 50%; background: var(--dark); display: grid; place-items: center; font-weight: 800; }
.icon-btn { width: 40px; height: 40px; border-radius: 10px; border: 0; background: transparent; color: var(--mint); display: grid; place-items: center; }
.icon-btn:hover { background: var(--dark); color: #fff; }
.main { flex: 1; width: 100%; max-width: 1440px; margin: 0 auto; padding: 24px clamp(16px, 3vw, 40px) 40px; }
.bottom-nav { display: none; }

@media (max-width: 860px) {
  .top { height: 60px; gap: 12px; }
  .top-nav { display: none; }
  .beta { font-size: 12px; padding: 3px 10px; }
  .avatar { display: none; }
  .main { padding: 16px 16px calc(88px + env(safe-area-inset-bottom)); }
  .bottom-nav {
    display: flex; position: fixed; inset-inline: 0; bottom: 0; z-index: 20; background: #fff;
    border-top: 1px solid var(--line); padding: 6px 4px calc(6px + env(safe-area-inset-bottom));
  }
  .bottom-link {
    flex: 1; display: flex; flex-direction: column; align-items: center; gap: 2px; font-size: 12px;
    color: var(--muted); padding: 6px 0; position: relative;
  }
  .bottom-link.router-link-active { color: var(--g); font-weight: 800; }
  .bottom-link.router-link-active::before {
    content: ''; position: absolute; top: -6px; width: 28px; height: 3px; border-radius: 3px; background: var(--or);
  }
}
</style>
