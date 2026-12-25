<script setup lang="ts">
const props = defineProps<{
  point: {
    date: string
    count: number
    sold: number
    canceled: number
    seller_canceled: number
    buyer_canceled: number
    carrier_canceled: number
    canceled_unknown: number
    returned: number
  }
  visible?: readonly string[]
}>()
const metrics = [
  { key: 'count', label: '订单总量', color: '#4f6df0' },
  { key: 'sold', label: '已签收', color: '#36a38a' },
  { key: 'canceled', label: '已取消', color: '#a0a9bb' },
  { key: 'seller_canceled', label: '卖家取消', color: '#c75e54' },
  { key: 'buyer_canceled', label: '买家取消', color: '#b8862e' },
  { key: 'carrier_canceled', label: '承运商取消', color: '#8295d8' },
  { key: 'canceled_unknown', label: '取消待核对', color: '#a0a9bb' },
  { key: 'returned', label: '拒收 / 退回', color: '#9a88c1' },
] as const
const CANCEL_KEYS = ['seller_canceled', 'buyer_canceled', 'carrier_canceled', 'canceled_unknown']
function isDimmed(key: string) {
  if (!props.visible) return false
  // 已取消 is the aggregate of the four cancellation breakdowns; keep it
  // highlighted while any breakdown series is visible.
  if (key === 'canceled') return !CANCEL_KEYS.some((k) => props.visible!.includes(k))
  return !props.visible.includes(key)
}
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
      :class="{ active: !isDimmed(item.key), dimmed: isDimmed(item.key) }"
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
