import './styles/base.css'

async function start() {
  try {
    const [{ createApp }, { default: App }, { router }] = await Promise.all([import('vue'), import('./App.vue'), import('./router')])
    createApp(App).use(router).mount('#app')
  } catch (e) {
    console.error(e)
    document.getElementById('app')!.innerHTML =
      '<p style="padding:24px;font-family:Tajawal,sans-serif">تعذّر تشغيل الموقع: إعدادات Supabase غير مكتملة.</p>'
  }
}
void start()
