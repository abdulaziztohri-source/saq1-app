import { createRouter, createWebHistory } from 'vue-router'
import { auth, ensureAuth } from './lib/auth'

declare module 'vue-router' {
  interface RouteMeta {
    public?: boolean
    admin?: boolean
    title?: string
  }
}

export const router = createRouter({
  history: createWebHistory(),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    { path: '/login', name: 'login', component: () => import('./views/LoginView.vue'), meta: { public: true, title: 'الدخول' } },
    { path: '/request-invite', name: 'request-invite', component: () => import('./views/RequestInviteView.vue'), meta: { public: true, title: 'طلب دعوة' } },
    { path: '/', name: 'home', component: () => import('./views/HomeView.vue'), meta: { title: 'الرئيسية' } },
    { path: '/library', name: 'library', component: () => import('./views/LibraryView.vue'), meta: { title: 'المكتبة' } },
    { path: '/drills/:number', name: 'drill', component: () => import('./views/ComingSoonView.vue'), meta: { title: 'تفاصيل التمرين' } },
    { path: '/sessions', name: 'sessions', component: () => import('./views/ComingSoonView.vue'), meta: { title: 'وحداتي' } },
    { path: '/templates/:id?', name: 'templates', component: () => import('./views/ComingSoonView.vue'), meta: { title: 'القوالب' } },
    { path: '/admin', name: 'admin', component: () => import('./views/AdminView.vue'), meta: { admin: true, title: 'الإدارة' } },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('./views/NotFoundView.vue'), meta: { public: true, title: 'الصفحة غير موجودة' } },
  ],
})

router.beforeEach(async (to) => {
  await ensureAuth()
  if (to.meta.public) {
    if (to.name === 'login' && auth.role) return { name: 'home' }
    return true
  }
  if (!auth.user || !auth.role) return { name: 'login', query: to.fullPath !== '/' ? { next: to.fullPath } : {} }
  if (to.meta.admin && auth.role !== 'admin') return { name: 'home', query: { denied: '1' } }
  return true
})

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} — SPACE++` : 'SPACE++'
})
