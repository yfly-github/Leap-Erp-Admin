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
const metric = ref<'count' | 'sold' | 'canceled' | 'returned'>('count')
const hovered = ref<number | null>(null)
const plot = ref<SVGSVGElement | null>(null)
const tooltipId = useId()

const series = computed(() => {
  if (!props.available) return []
  const rows = props.data.filter((row) => row.date)
  const start = props.start || rows[0]?.date
  // When the range is open-ended ("全部"), the backend only returns days that
  // have orders, so extend the plotted window to today instead of stopping
  // at the last row — otherwise the most recent (zero-order) days vanish.
  const todayKey = dateKey(new Date())
  const lastRowDate = rows.reduce((max, row) => (row.date! > max ? row.date! : max), '')
  const end = props.end || (lastRowDate < todayKey ? todayKey : lastRowDate) || undefined
  if (!start || !end) return []
  const first = new Date(start + 'T00:00:00')
  const last = new Date(end + 'T00:00:00')
  const byDate = new Map(rows.map((row) => [row.date, row]))
  const result: {
    date: string
    value: number
    count: number
    sold: number
    canceled: number
    returned: number
  }[] = []

  // Preserve zero-order days. Cap only the plotted window, never the aggregates.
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
    result.push({
      date: key,
      value: Number(row?.[metric.value] || 0),
      count: Number(row?.count || 0),
      sold: Number(row?.sold || 0),
      canceled: Number(row?.canceled || 0),
      returned: Number(row?.returned || 0),
    })
  }

  return result
})

const max = computed(
  () => Math.ceil(Math.max(4, ...series.value.map((point) => point.value)) / 4) * 4,
)
const points = computed(() =>
  series.value.map((point, index) => ({
    ...point,
    x: 48 + (index / Math.max(1, series.value.length - 1)) * 710,
    y: 210 - (point.value / max.value) * 175,
  })),
)
const line = computed(() => points.value.map((point) => `${point.x},${point.y}`).join(' '))
const area = computed(() =>
  points.value.length ? `48,210 ${line.value} ${points.value.at(-1)!.x},210` : '',
)
const ticks = computed(() =>
  points.value.filter((_, index) => index % Math.max(1, Math.ceil(points.value.length / 6)) === 0),
)
const activePoint = computed(() =>
  hovered.value === null ? undefined : points.value[hovered.value],
)
const tooltipStyle = computed(() => ({ left: ((activePoint.value?.x || 0) / 800) * 100 + '%' }))
watch([() => props.data, () => props.start, () => props.end, metric, () => props.available], () => {
  hovered.value = null
})

function movePointer(event: PointerEvent) {
  const rect = plot.value?.getBoundingClientRect()
  if (!rect || !rect.width || !points.value.length) return
  const x = ((event.clientX - rect.left) / rect.width) * 800
  if (x < 48 || x > 758) {
    hovered.value = null
    return
  }
  hovered.value = Math.max(
    0,
    Math.min(points.value.length - 1, Math.round(((x - 48) / 710) * (points.value.length - 1))),
  )
}
function moveKeyboard(event: KeyboardEvent) {
  if (!points.value.length) return
  const current = hovered.value ?? points.value.length - 1
  if (event.key === 'ArrowLeft') hovered.value = Math.max(0, current - 1)
  else if (event.key === 'ArrowRight')
    hovered.value = Math.min(points.value.length - 1, current + 1)
  else if (event.key === 'Home') hovered.value = 0
  else if (event.key === 'End') hovered.value = points.value.length - 1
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
            text="按所选日期类型和浏览器时区归集，空白日期补零，最多展示 366 天。签收、取消与拒收/退回曲线表示这些日期下订单的当前状态，并非当天发生的全部签收或取消事件。"
          />
        </h2>
        <p>{{ timeField === 'signed_at' ? '按签收日期' : '按下单日期' }} · 单位：笔</p>
      </div>
      <select
        v-model="metric"
        aria-label="趋势指标"
      >
        <option value="count">订单总量</option>
        <option value="sold">签收订单</option>
        <option value="canceled">取消订单</option>
        <option value="returned">拒收 / 退回</option>
      </select>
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
        @focus="hovered = hovered ?? points.length - 1"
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
          <polyline
            :points="line"
            fill="none"
            stroke="#4263eb"
            stroke-width="2.5"
            stroke-linejoin="round"
          />
          <line
            v-if="activePoint"
            :x1="activePoint.x"
            :x2="activePoint.x"
            y1="30"
            y2="210"
            stroke="#a9b8d4"
            stroke-width="1"
            stroke-dasharray="4 4"
          />
          <circle
            v-for="point in points"
            :key="point.date"
            :cx="point.x"
            :cy="point.y"
            :r="point.value ? 3 : 5"
            :fill="point.value ? '#4263eb' : 'transparent'"
          >
            <title>{{ point.date }}：{{ point.value }} 笔</title>
          </circle>
          <circle
            v-if="activePoint"
            :cx="activePoint.x"
            :cy="activePoint.y"
            r="5"
            fill="#4263eb"
            stroke="#fff"
            stroke-width="2"
          />
          <text
            v-for="point in ticks"
            :key="point.date"
            :x="point.x"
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
          :metric="metric"
          :style="tooltipStyle"
          :class="{ 'align-start': activePoint.x < 220, 'align-end': activePoint.x > 550 }"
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
