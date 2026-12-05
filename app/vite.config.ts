import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// https://vite.dev/config/
// VITE_BASE: مسار الموقع إن لم يكن في جذر النطاق، مثل /saq1-app/ على GitHub Pages.
export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: [vue()],
})
