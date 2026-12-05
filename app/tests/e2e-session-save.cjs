// اختبار انحدار: حفظ وحدة جديدة مرتين يجب ألا ينشئ نسختين.
// يعمل على وضع العرض المحلي فقط (دون Supabase):
//   VITE_SUPABASE_URL= VITE_SUPABASE_ANON_KEY= npx vite --port 5174
//   BASE_URL=http://localhost:5174 node tests/e2e-session-save.cjs
const { chromium } = require('playwright')
const B = process.env.BASE_URL ?? 'http://localhost:5174'
let failed = 0
const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', m); if (!c) failed++ }

;(async () => {
  const b = await chromium.launch()
  const p = await b.newPage({ viewport: { width: 820, height: 1180 } })
  p.on('dialog', (d) => d.accept())
  await p.goto(B + '/login')
  await p.fill('input[type=email]', 'coach@example.com')
  await p.fill('input[placeholder="SPACE-XXXXXXXX"]', 'DEMO-COACH')
  await p.click('button:has-text("أرسل رمز التحقق")')
  await p.fill('input[autocomplete=one-time-code]', '000000')
  await p.click('button:has-text("ادخل")')
  await p.waitForURL(B + '/')

  await p.goto(B + '/sessions/new')
  await p.fill('#s-title', 'حصة أ')
  const save = p.locator('button:has-text("حفظ الوحدة"):visible').first()
  await save.click()
  await p.waitForURL(/\/sessions\/[0-9a-f-]{36}/)
  await p.waitForSelector('text=حُفظت الوحدة')
  const firstUrl = p.url().split('?')[0]
  ok((await p.textContent('h1')).includes('تعديل الوحدة'), 'العنوان يصبح «تعديل الوحدة» بعد الحفظ الأول')
  ok(await p.locator('a:has-text("طباعة")').isVisible(), 'زر الطباعة يظهر بعد الحفظ الأول')

  await p.fill('#s-title', 'حصة أ معدلة')
  await save.click()
  await p.waitForSelector('text=حُفظت الوحدة')
  ok(p.url().split('?')[0] === firstUrl, 'الحفظ الثاني يبقى على الوحدة نفسها')

  await p.goto(B + '/sessions')
  await p.waitForSelector('.row')
  const titles = await p.locator('.row b').allTextContents()
  ok(titles.length === 1, `عدد الوحدات بعد حفظين = ${titles.length} (المتوقع ١)`)
  ok(titles[0] === 'حصة أ معدلة', 'الوحدة تحمل العنوان المعدّل')

  await b.close()
  console.log(failed ? `${failed} فشل` : 'كل الاختبارات نجحت')
  process.exit(failed ? 1 : 0)
})().catch((e) => { console.error('FAILED', e.message); process.exit(1) })
