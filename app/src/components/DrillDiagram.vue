<script setup lang="ts">
// رسوم أصلية من هوية SPACE++: دائرة بيضاء = لاعبونا، داكنة = المنافس، برتقالية = الكرة.
// خط متصل = جري، منقط = تمرير.
withDefaults(defineProps<{ kind?: number; label: string; size?: number }>(), { kind: 0, size: 96 })
</script>

<template>
  <svg :width="size" :height="size" viewBox="0 0 96 96" role="img" :aria-label="label">
    <rect width="96" height="96" rx="12" fill="#1E7A50" />
    <path d="M0 24h96M0 72h96" stroke="#1A6E48" stroke-width="24" />
    <rect x="5" y="5" width="86" height="86" rx="3" fill="none" stroke="#FFF" stroke-opacity=".75" stroke-width="1.5" />
    <rect x="28" y="5" width="40" height="17" fill="none" stroke="#FFF" stroke-opacity=".75" stroke-width="1.5" />
    <g v-if="kind === 0">
      <circle cx="30" cy="70" r="6" fill="#FFF" /><circle cx="64" cy="58" r="6" fill="#FFF" />
      <circle cx="48" cy="40" r="6" fill="#0B1F15" stroke="#FFF" />
      <path d="M36 68 58 60" stroke="#FFF" stroke-dasharray="1 5" stroke-linecap="round" stroke-width="2.5" />
      <path d="M64 51C62 40 56 30 51 20" fill="none" stroke="#FFF" stroke-width="2.5" stroke-linecap="round" />
      <circle cx="38" cy="66" r="3.5" fill="#F26B1D" />
    </g>
    <g v-else-if="kind === 1">
      <circle cx="82" cy="52" r="6" fill="#FFF" /><circle cx="40" cy="46" r="6" fill="#FFF" />
      <circle cx="56" cy="32" r="6" fill="#0B1F15" stroke="#FFF" />
      <path d="M79 45C74 26 58 20 46 24" fill="none" stroke="#FFF" stroke-dasharray="1 5" stroke-linecap="round" stroke-width="2.5" />
      <path d="M40 39 44 24" stroke="#FFF" stroke-width="2.5" stroke-linecap="round" />
      <circle cx="78" cy="60" r="3.5" fill="#F26B1D" />
    </g>
    <g v-else-if="kind === 2">
      <circle cx="30" cy="80" r="6" fill="#FFF" /><circle cx="66" cy="78" r="6" fill="#FFF" />
      <circle cx="48" cy="58" r="6" fill="#0B1F15" stroke="#FFF" />
      <path d="M30 73C30 58 34 40 40 24" fill="none" stroke="#FFF" stroke-width="2.5" stroke-linecap="round" />
      <path d="M66 71C66 56 60 40 56 26" fill="none" stroke="#FFF" stroke-width="2.5" stroke-linecap="round" />
      <circle cx="36" cy="78" r="3.5" fill="#F26B1D" />
    </g>
    <g v-else>
      <circle cx="24" cy="30" r="6" fill="#FFF" /><circle cx="72" cy="30" r="6" fill="#FFF" />
      <circle cx="24" cy="70" r="6" fill="#FFF" /><circle cx="72" cy="70" r="6" fill="#FFF" />
      <circle cx="44" cy="50" r="6" fill="#0B1F15" stroke="#FFF" /><circle cx="56" cy="44" r="6" fill="#0B1F15" stroke="#FFF" />
      <path d="M30 32 66 66" stroke="#FFF" stroke-dasharray="1 5" stroke-linecap="round" stroke-width="2.5" />
      <circle cx="28" cy="36" r="3.5" fill="#F26B1D" />
    </g>
  </svg>
</template>
