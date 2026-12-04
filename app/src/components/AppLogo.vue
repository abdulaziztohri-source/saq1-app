<script setup lang="ts">
withDefaults(defineProps<{ fg?: string; acc?: string; size?: number; word?: boolean; wordColor?: string }>(), {
  fg: '#FFFFFF',
  acc: '#F26B1D',
  size: 36,
  word: true,
  wordColor: '#FFFFFF',
})
</script>

<template>
  <span class="logo" role="img" aria-label="SPACE++">
    <svg :width="size * 1.1" :height="size" viewBox="0 0 220 200" aria-hidden="true">
      <path d="M144 44H82A28 28 0 0 0 82 100H118A28 28 0 0 1 118 156H62" fill="none" :stroke="fg" stroke-width="18" stroke-linecap="round" stroke-linejoin="round" />
      <circle cx="44" cy="156" r="15" fill="none" :stroke="fg" stroke-width="8" />
      <path d="M140 26 166 44 140 62Z" :fill="fg" :stroke="fg" stroke-width="6" stroke-linejoin="round" />
      <circle cx="186" cy="74" r="11" :fill="acc" />
      <path d="M172 26H188M180 18V34M196 26H212M204 18V34" :stroke="fg" stroke-width="7" stroke-linecap="round" />
    </svg>
    <span v-if="word" class="word" :style="{ color: wordColor, fontSize: size * 0.62 + 'px' }">SPACE<b :style="{ color: acc }">++</b></span>
  </span>
</template>

<style scoped>
.logo { display: inline-flex; align-items: center; gap: 8px; direction: ltr; }
.word { font-family: 'Outfit', sans-serif; font-weight: 800; letter-spacing: .02em; line-height: 1; }
.word b { font-weight: 800; margin-inline-start: 2px; }
</style>
