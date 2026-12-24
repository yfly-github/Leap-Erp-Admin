<script setup lang="ts">
import { computed } from 'vue'
import { statusDescriptions, statusLabels } from '../../utils/labels'
import HelpTooltip from '../common/HelpTooltip.vue'

const props = withDefaults(
  defineProps<{ code?: string | null; badge?: boolean; fallback?: string }>(),
  { badge: false, fallback: '—' },
)
const text = computed(() => statusLabels[props.code || ''] || props.code || props.fallback)
const description = computed(() => statusDescriptions[props.code || ''])
</script>

<template>
  <span class="order-status-label">
    <span :class="badge ? ['badge', code === 'sold' ? 'success' : 'neutral'] : undefined">
      {{ text }}
    </span>
    <HelpTooltip
      v-if="description"
      :text="description"
      :label="text + '说明'"
    />
  </span>
</template>

<style scoped>
.order-status-label {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  vertical-align: middle;
}
</style>
