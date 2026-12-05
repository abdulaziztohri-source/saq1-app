<script setup lang="ts">
import { ref } from 'vue'
import AppLogo from '../components/AppLogo.vue'
import { backend } from '../lib'

const email = ref('')
const name = ref('')
const note = ref('')
const busy = ref(false)
const done = ref(false)
const error = ref('')

async function submit() {
  error.value = ''
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.value.trim())) return (error.value = 'اكتب بريدًا إلكترونيًا صحيحًا.')
  busy.value = true
  try {
    await backend.requestInvite({ email: email.value, name: name.value, note: note.value })
    done.value = true
  } catch {
    error.value = 'تعذّر إرسال الطلب. حاول مرة أخرى.'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="page">
    <div class="box card">
      <AppLogo fg="#155C3B" word-color="#155C3B" :size="40" />
      <template v-if="!done">
        <h1>اطلب دعوة</h1>
        <p class="muted">نراجع الطلبات يدويًا. <b>إرسال الطلب لا يمنحك دخولًا</b>؛ ستصلك دعوة على بريدك إن قُبل طلبك.</p>
        <form class="stack" @submit.prevent="submit" novalidate>
          <label class="field">البريد الإلكتروني
            <input v-model="email" class="input ltr" type="email" autocomplete="email" maxlength="254" required />
          </label>
          <label class="field">اسمك <small>(اختياري)</small>
            <input v-model="name" class="input" autocomplete="name" maxlength="80" />
          </label>
          <label class="field">الفئة التي تدربها أو ملاحظة <small>(اختياري، دون أسماء لاعبين)</small>
            <textarea v-model="note" class="input" maxlength="500" rows="3"></textarea>
          </label>
          <p v-if="error" class="alert alert-error" role="alert">{{ error }}</p>
          <button class="btn btn-primary btn-block" :disabled="busy">{{ busy ? 'جارٍ الإرسال…' : 'أرسل الطلب' }}</button>
        </form>
      </template>
      <template v-else>
        <h1>وصلنا طلبك</h1>
        <p class="alert alert-info" role="status">شكرًا لك. سنراجع الطلب ونرسل الدعوة إلى بريدك إن قُبل. حتى ذلك الحين لا يمكن الدخول إلى المكتبة.</p>
      </template>
      <RouterLink :to="{ name: 'login' }" class="back">العودة إلى الدخول</RouterLink>
    </div>
  </div>
</template>

<style scoped>
.page { min-height: 100dvh; display: grid; place-items: center; padding: 24px 16px; }
.box { width: 100%; max-width: 480px; padding: 32px clamp(20px, 4vw, 36px); display: flex; flex-direction: column; gap: 18px; }
h1 { font-size: 28px; }
.stack { display: flex; flex-direction: column; gap: 16px; }
.back { font-weight: 700; }
</style>
