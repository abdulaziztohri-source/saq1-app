<script setup lang="ts">
import { useRoute } from 'vue-router'
const route = useRoute()
</script>

<template>
  <div class="soon card">
    <h1>{{ route.meta.title }}</h1>
    <p class="muted">هذه الشاشة ضمن المرحلة التالية من النموذج الأولي، بعد موافقتك على المرحلة الأولى.</p>
    <RouterLink :to="{ name: 'library' }" class="btn btn-green">العودة إلى المكتبة</RouterLink>
  </div>
</template>

<style scoped>
.soon { max-width: 560px; margin: 40px auto; padding: 36px 28px; display: flex; flex-direction: column; gap: 14px; align-items: flex-start; }
</style>
