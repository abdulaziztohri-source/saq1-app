<script setup lang="ts">
import DrillDiagram from './DrillDiagram.vue'
import StatusBadge from './StatusBadge.vue'
import Icon from './Icon.vue'
import { ageRange, goalLabel, positionLabel } from '../lib/labels'
import type { Drill } from '../lib/types'

const props = defineProps<{ drill: Drill }>()
const tags = () => [...props.drill.positions.map(positionLabel), ...(props.drill.goals.length > 4 ? ['كل الأهداف'] : props.drill.goals.map(goalLabel))]
</script>

<template>
  <article class="drill card">
    <RouterLink :to="{ name: 'drill', params: { number: drill.number } }" class="hit" :aria-label="drill.title" />
    <div class="pitch"><DrillDiagram :kind="drill.diagram_kind" :label="`رسم توضيحي: ${drill.title}`" :size="150" /></div>
    <div class="body">
      <div class="badges">
        <StatusBadge :status="drill.status" />
        <span class="age u">{{ ageRange(drill.age_min, drill.age_max) }}</span>
      </div>
      <h3>{{ drill.title }}</h3>
      <p class="tags">{{ tags().join(' · ') }}</p>
      <div class="meta">
        <span><Icon name="players" :size="17" /> {{ drill.players_text }}</span>
        <span><Icon name="clock" :size="17" /> {{ drill.duration_text }}</span>
      </div>
    </div>
  </article>
</template>

<style scoped>
.drill { position: relative; overflow: hidden; display: flex; flex-direction: column; transition: box-shadow .15s ease, transform .15s ease; }
.drill:hover { box-shadow: var(--shadow); transform: translateY(-2px); }
.hit { position: absolute; inset: 0; z-index: 1; border-radius: 16px; }
.pitch { background: var(--grass); display: grid; place-items: center; height: 168px; }
.body { padding: 14px 16px 16px; display: flex; flex-direction: column; gap: 8px; flex: 1; }
.badges { display: flex; gap: 6px; align-items: center; }
.age { font-size: 12px; color: var(--g); background: var(--mintl); padding: 3px 8px; border-radius: 6px; }
h3 { font-size: 17px; }
.tags { font-size: 13px; color: var(--muted); }
.meta { margin-top: auto; display: flex; flex-wrap: wrap; gap: 6px 14px; font-size: 14px; color: var(--muted); }
.meta span { display: inline-flex; align-items: center; gap: 5px; }
@media (max-width: 560px) {
  .drill { flex-direction: row; }
  .pitch { height: auto; width: 112px; flex-shrink: 0; }
  .pitch :deep(svg) { width: 96px; height: 96px; }
  .body { padding: 12px; gap: 6px; }
  h3 { font-size: 16px; }
  .tags { display: none; }
}
</style>
