<script setup lang="ts">
import { CircleHelp } from 'lucide-vue-next'

defineProps<{ text: string; label?: string }>()
</script>

<template>
  <button
    type="button"
    class="help-tooltip"
    :title="text"
    :aria-label="label ? label + '：' + text : text"
  >
    <CircleHelp
      :size="13"
      aria-hidden="true"
    />
  </button>
</template>

<style scoped>
.help-tooltip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 18px;
  height: 18px;
  padding: 2px;
  color: #93a1b8;
  background: transparent;
  border: 0;
  border-radius: 4px;
  cursor: help;
  vertical-align: middle;
}
.help-tooltip:hover,
.help-tooltip:focus-visible {
  color: var(--primary);
  background: #eaf0ff;
}
.help-tooltip:focus-visible {
  outline: 2px solid #b6c5ff;
  outline-offset: 1px;
}
</style>
