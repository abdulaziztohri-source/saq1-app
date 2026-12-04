import type { Backend } from './backend'
import { createSupabaseBackend } from './supabaseBackend'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/**
 * مع إعدادات Supabase: الوضع الحقيقي (المحتوى محمي بـ RLS ولا يُضمَّن في ملفات الموقع).
 * دونها: وضع العرض المحلي، ويُحمَّل في ملف منفصل فقط عند الحاجة.
 * بناء الإنتاج يرفض وضع العرض إلا إذا ضُبط VITE_ALLOW_DEMO=true صراحة.
 */
async function pick(): Promise<Backend> {
  if (url && key) return createSupabaseBackend(url, key)
  if (import.meta.env.PROD && import.meta.env.VITE_ALLOW_DEMO !== 'true') {
    throw new Error('missing_supabase_config')
  }
  const { createDemoBackend } = await import('./demoBackend')
  return createDemoBackend()
}

export const backend: Backend = await pick()
