<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ value?: number | null; currency?: string | null; report?: boolean }>()
const label = computed(() => {
  if (props.value == null) return '—'
  if (!props.currency) return `${props.value.toFixed(2)}${props.report ? '（报表币种）' : ''}`
  return new Intl.NumberFormat('zh-CN', { style: 'currency', currency: props.currency }).format(
    props.value,
  )
})
</script>

<template>
  <span class="number">{{ label }}</span>
</template>
