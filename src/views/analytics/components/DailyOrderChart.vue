<script setup lang="ts">
import { computed, ref } from 'vue'
import type { OrderStatistics } from '../../../types/wb'

const props = defineProps<{ data: OrderStatistics['daily']; start: string; end: string }>()
const metric = ref<'count' | 'sold' | 'canceled'>('count')

const series = computed(() => {
  const rows = props.data.filter((row) => row.date)
  const start = props.start || rows[0]?.date
  const end = props.end || rows.at(-1)?.date
  if (!start || !end) return []
  const first = new Date(start + 'T00:00:00')
  const last = new Date(end + 'T00:00:00')
  const byDate = new Map(rows.map((row) => [row.date, row]))
  const result: { date: string; value: number }[] = []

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
    result.push({ date: key, value: Number(byDate.get(key)?.[metric.value] || 0) })
  }

  return result
})

const max = computed(() => Math.max(4, ...series.value.map((point) => point.value)))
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
</script>

<template>
  <section class="panel chart-panel">
    <div class="panel-heading">
      <div>
        <h2>每日订单趋势</h2>
        <p>按浏览器所在时区归集 · 空白日期补零 · 最多显示最近 366 天</p>
      </div>
      <select
        v-model="metric"
        aria-label="趋势指标"
      >
        <option value="count">订单总量</option>
        <option value="sold">签收订单</option>
        <option value="canceled">取消订单</option>
      </select>
    </div>
    <svg
      v-if="series.length"
      viewBox="0 0 800 255"
      role="img"
      aria-label="每日订单数量趋势"
    >
      <defs>
        <linearGradient
          id="order-trend-fill"
          x1="0"
          x2="0"
          y1="0"
          y2="1"
        >
          <stop
            offset="0%"
            stop-color="#4263eb"
            stop-opacity=".18"
          />
          <stop
            offset="100%"
            stop-color="#4263eb"
            stop-opacity="0"
          />
        </linearGradient>
      </defs>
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
          {{ ((max * level) / 4).toFixed(max <= 4 ? 0 : 1) }}
        </text>
      </g>
      <polygon
        :points="area"
        fill="url(#order-trend-fill)"
      />
      <polyline
        :points="line"
        fill="none"
        stroke="#4263eb"
        stroke-width="2.5"
        stroke-linejoin="round"
      />
      <circle
        v-for="point in points"
        :key="point.date"
        :cx="point.x"
        :cy="point.y"
        r="3"
        fill="#4263eb"
      >
        <title>{{ point.date }}：{{ point.value }} 笔</title>
      </circle>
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
    <div
      v-else
      class="empty-state"
    >
      <p>此时间范围暂无订单趋势</p>
    </div>
  </section>
</template>
