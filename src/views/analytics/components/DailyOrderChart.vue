<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import DailyOrderTooltip from './DailyOrderTooltip.vue'
import HelpTooltip from '../../../components/common/HelpTooltip.vue'
import type { OrderStatistics } from '../../../types/wb'
import { dateKey } from '../../../utils/dateRange'

const props = withDefaults(
  defineProps<{
    data: OrderStatistics['daily']
    start: string
    end: string
    timeField?: 'ordered_at' | 'signed_at'
    available?: boolean
  }>(),
  { timeField: 'ordered_at', available: true },
)

type MetricKey =
  | 'count'
  | 'sold'
  | 'seller_canceled'
  | 'buyer_canceled'
  | 'carrier_canceled'
  | 'canceled_unknown'
  | 'returned'

const SERIES = [
  { key: 'count', label: '订单总量', color: '#4f6df0', width: 2.5, dashed: false },
  { key: 'sold', label: '已签收', color: '#36a38a', width: 2, dashed: false },
  { key: 'seller_canceled', label: '卖家取消', color: '#c75e54', width: 2, dashed: false },
  { key: 'buyer_canceled', label: '买家取消', color: '#b8862e', width: 2, dashed: false },
  { key: 'carrier_canceled', label: '承运商取消', color: '#8295d8', width: 2, dashed: false },
  { key: 'canceled_unknown', label: '取消待核对', color: '#a0a9bb', width: 1.5, dashed: true },
  { key: 'returned', label: '拒收 / 退回', color: '#9a88c1', width: 2, dashed: false },
] as const

const enabled = ref<Record<MetricKey, boolean>>({
  count: true,
  sold: true,
  seller_canceled: true,
  buyer_canceled: true,
  carrier_canceled: true,
  canceled_unknown: true,
  returned: true,
})
function toggle(key: MetricKey) {
  // Keep at least one series visible so the chart never goes blank.
  const activeCount = Object.values(enabled.value).filter(Boolean).length
  if (enabled.value[key] && activeCount <= 1) return
  enabled.value[key] = !enabled.value[key]
  hovered.value = null
}
const visibleSeries = computed(() => SERIES.filter((s) => enabled.value[s.key]))

const hovered = ref<number | null>(null)
const plot = ref<SVGSVGElement | null>(null)
const tooltipId = useId()

const series = computed(() => {
  if (!props.available) return []
  const rows = props.data.filter((row) => row.date)
  const start = props.start || rows[0]?.date
  const todayKey = dateKey(new Date())
  const lastRowDate = rows.reduce((max, row) => (row.date! > max ? row.date! : max), '')
  const end = props.end || (lastRowDate < todayKey ? todayKey : lastRowDate) || undefined
  if (!start || !end) return []
  const first = new Date(start + 'T00:00:00')
  const last = new Date(end + 'T00:00:00')
  const byDate = new Map(rows.map((row) => [row.date, row]))
  const result: {
    date: string
    count: number
    sold: number
    canceled: number
    seller_canceled: number
    buyer_canceled: number
    carrier_canceled: number
    canceled_unknown: number
    returned: number
  }[] = []
  const floor = new Date(last)
  floor.setDate(floor.getDate() - 365)
  if (first < floor) first.setTime(floor.getTime())
  for (const day = new Date(first); day <= last; day.setDate(day.getDate() + 1)) {
    const key = [
      day.getFullYear(),
      String(day.getMonth() + 1).padStart(2, '0'),
      String(day.getDate()).padStart(2, '0'),
    ].join('-')
    const row = byDate.get(key)
    const num = (v?: number) => Number(v || 0)
    result.push({
      date: key,
      count: num(row?.count),
      sold: num(row?.sold),
      canceled: num(row?.canceled),
      seller_canceled: num(row?.seller_canceled),
      buyer_canceled: num(row?.buyer_canceled),
      carrier_canceled: num(row?.carrier_canceled),
      canceled_unknown: num(row?.canceled_unknown),
      returned: num(row?.returned),
    })
  }
  return result
})

const max = computed(() => {
  let peak = 4
  for (const p of series.value)
    for (const s of visibleSeries.value) peak = Math.max(peak, p[s.key])
  return Math.ceil(peak / 4) * 4
})
const xAt = (i: number) => 48 + (i / Math.max(1, series.value.length - 1)) * 710
const yAt = (v: number) => 210 - (v / max.value) * 175
const lines = computed(() =>
  visibleSeries.value.map((s) => ({
    ...s,
    polyline: series.value.map((p, i) => `${xAt(i)},${yAt(p[s.key])}`).join(' '),
  })),
)
const area = computed(() => {
  // Area fill only under the first visible series (订单总量 by default).
  const first = lines.value[0]
  if (!first || !series.value.length) return ''
  return `48,210 ${first.polyline} ${xAt(series.value.length - 1)},210`
})
const ticks = computed(() =>
  series.value.filter((_, index) => index % Math.max(1, Math.ceil(series.value.length / 6)) === 0),
)
const activePoint = computed(() =>
  hovered.value === null ? undefined : series.value[hovered.value],
)
const activeX = computed(() => (hovered.value === null ? 0 : xAt(hovered.value)))
const tooltipStyle = computed(() => ({ left: ((activeX.value || 0) / 800) * 100 + '%' }))
watch([() => props.data, () => props.start, () => props.end, () => props.available], () => {
  hovered.value = null
})

function movePointer(event: PointerEvent) {
  const rect = plot.value?.getBoundingClientRect()
  if (!rect || !rect.width || !pointsLength.value) return
  const x = ((event.clientX - rect.left) / rect.width) * 800
  if (x < 48 || x > 758) {
    hovered.value = null
    return
  }
  hovered.value = Math.max(
    0,
    Math.min(pointsLength.value - 1, Math.round(((x - 48) / 710) * (pointsLength.value - 1))),
  )
}
const pointsLength = computed(() => series.value.length)
function moveKeyboard(event: KeyboardEvent) {
  if (!pointsLength.value) return
  const current = hovered.value ?? pointsLength.value - 1
  if (event.key === 'ArrowLeft') hovered.value = Math.max(0, current - 1)
  else if (event.key === 'ArrowRight')
    hovered.value = Math.min(pointsLength.value - 1, current + 1)
  else if (event.key === 'Home') hovered.value = 0
  else if (event.key === 'End') hovered.value = pointsLength.value - 1
  else return
  event.preventDefault()
}
</script>

<template>
  <section class="panel chart-panel">
    <div class="panel-heading">
      <div>
        <h2>
          每日订单趋势
          <HelpTooltip
            text="同一图中同显订单总量、已签收、四类取消（卖家/买家/承运商/待核对）与拒收/退回，点击图例可单独开关某条曲线。取消待核对为只有 wbStatus=canceled 且无明确发起方标记的订单。按所选日期归集订单的当前状态，并非当天发生的事件数。"
          />
        </h2>
        <p>{{ timeField === 'signed_at' ? '按签收日期' : '按下单日期' }} · 单位：笔</p>
      </div>
    </div>
    <div
      class="daily-chart-legend"
      role="group"
      aria-label="趋势曲线开关"
    >
      <button
        v-for="s in SERIES"
        :key="s.key"
        type="button"
        class="daily-chart-legend-item"
        :class="{ off: !enabled[s.key] }"
        :aria-pressed="enabled[s.key]"
        :title="enabled[s.key] ? `隐藏${s.label}` : `显示${s.label}`"
        @click="toggle(s.key)"
      >
        <i :style="{ background: s.color }" />
        {{ s.label }}
      </button>
    </div>
    <div
      v-if="series.length"
      class="daily-chart-plot"
    >
      <div
        class="daily-chart-canvas"
        tabindex="0"
        role="group"
        aria-label="每日订单趋势，使用左右方向键查看日期详情"
        :aria-describedby="activePoint ? tooltipId : undefined"
        @pointermove="movePointer"
        @pointerdown="movePointer"
        @pointerleave="hovered = null"
        @keydown="moveKeyboard"
        @focus="hovered = hovered ?? pointsLength - 1"
        @blur="hovered = null"
      >
        <svg
          ref="plot"
          viewBox="0 0 800 255"
          role="img"
          aria-label="每日订单数量趋势"
        >
          <g
            v-for="level in [0, 1, 2, 3, 4]"
            :key="level"
          >
            <line
              x1="48"
              x2="758"
              :y1="210 - (level / 4) * 175"
              :y2="210 - (level / 4) * 175"
              stroke="#edf0f7"
              stroke-dasharray="4 5"
            />
            <text
              x="35"
              :y="214 - (level / 4) * 175"
              text-anchor="end"
              class="chart-label"
            >
              {{ (max * level) / 4 }}
            </text>
          </g>
          <polygon
            :points="area"
            fill="#eff3ff"
          />
          <g
            v-for="line in lines"
            :key="line.key"
          >
            <polyline
              :points="line.polyline"
              :stroke="line.color"
              :stroke-width="line.width"
              :stroke-dasharray="line.dashed ? '5 4' : undefined"
              fill="none"
              stroke-linejoin="round"
            />
            <circle
              v-for="(point, i) in series"
              :key="point.date"
              :cx="xAt(i)"
              :cy="yAt(point[line.key])"
              :r="point[line.key] ? 2.5 : 0"
              :fill="line.color"
            >
              <title>{{ point.date }} {{ line.label }}：{{ point[line.key] }} 笔</title>
            </circle>
          </g>
          <line
            v-if="activePoint"
            :x1="activeX"
            :x2="activeX"
            y1="30"
            y2="210"
            stroke="#a9b8d4"
            stroke-width="1"
            stroke-dasharray="4 4"
          />
          <template v-if="activePoint">
            <circle
              v-for="line in lines"
              :key="`hover-${line.key}`"
              :cx="activeX"
              :cy="yAt(activePoint[line.key])"
              r="4"
              :fill="line.color"
              stroke="#fff"
              stroke-width="2"
            />
          </template>
          <text
            v-for="point in ticks"
            :key="point.date"
            :x="xAt(series.indexOf(point))"
            y="239"
            text-anchor="middle"
            class="chart-label"
          >
            {{ point.date.slice(5) }}
          </text>
        </svg>
        <DailyOrderTooltip
          v-if="activePoint"
          :id="tooltipId"
          :point="activePoint"
          :visible="visibleSeries.map((s) => s.key)"
          :style="tooltipStyle"
          :class="{ 'side-left': activeX > 420 }"
        />
      </div>
    </div>
    <div
      v-else
      class="empty-state"
    >
      <p>{{ available ? '此时间范围暂无订单趋势' : '等待统计数据' }}</p>
    </div>
  </section>
</template>
