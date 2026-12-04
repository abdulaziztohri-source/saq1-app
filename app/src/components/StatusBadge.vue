<script setup lang="ts">
import { STATUS_LABEL } from '../lib/labels'
import type { DrillStatus } from '../lib/types'
// «موثّق» تظهر فقط إن كانت الحالة في قاعدة البيانات verified، والقاعدة ترفضها دون مراجع وتاريخ.
defineProps<{ status: DrillStatus }>()
</script>

<template>
  <span class="badge" :class="status">{{ STATUS_LABEL[status] }}</span>
</template>

<style scoped>
.badge { display: inline-flex; align-items: center; font-size: 12px; font-weight: 700; padding: 3px 9px; border-radius: 6px; white-space: nowrap; }
.pending_review { background: var(--orl); color: var(--otxt); }
.draft { border: 1px dashed var(--muted); color: var(--muted); padding: 2px 8px; }
.verified { background: var(--g); color: #fff; }
</style>
