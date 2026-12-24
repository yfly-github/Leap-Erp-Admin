<script setup lang="ts">
defineProps<{
  point: { date: string; count: number; sold: number; canceled: number }
  metric: 'count' | 'sold' | 'canceled'
}>()
const metrics = [
  { key: 'count', label: '订单总量', color: '#4f6df0' },
  { key: 'sold', label: '已签收', color: '#36a38a' },
  { key: 'canceled', label: '已取消 / 退回', color: '#a0a9bb' },
] as const
</script>

<template>
  <div
    class="daily-chart-tooltip"
    role="tooltip"
    aria-live="polite"
  >
    <strong>{{ point.date.replaceAll('-', '/') }}</strong>
    <div
      v-for="item in metrics"
      :key="item.key"
      :class="{ active: metric === item.key }"
    >
      <span>
        <i :style="{ background: item.color }" />
        {{ item.label }}
      </span>
      <b>
        {{ point[item.key] }}
        <small>笔</small>
      </b>
    </div>
  </div>
</template>
