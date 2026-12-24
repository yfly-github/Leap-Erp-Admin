<script setup lang="ts">
import { computed } from 'vue'
import { statusDescriptions, statusLabels } from '../../../utils/labels'
import HelpTooltip from '../../../components/common/HelpTooltip.vue'
import type { OrderStatistics } from '../../../types/wb'

const props = defineProps<{ data: OrderStatistics['distribution']; total: number }>()
const rows = computed(() => [...props.data].sort((a, b) => b.count - a.count))
const colors: Record<string, string> = {
  sold: '#36a38a',
  canceled: '#a0a9bb',
  canceled_by_client: '#b88978',
  declined_by_client: '#b88978',
  defect: '#b88978',
  waiting: '#e7a34d',
  delivering_by_carrier: '#4f6df0',
  sorted: '#8295d8',
  ready_for_pickup: '#8295d8',
}
function statusColor(status: string) {
  return colors[status] || '#a7b3c6'
}
</script>

<template>
  <section class="panel distribution-panel">
    <div class="panel-heading">
      <div>
        <h2>WB 状态分布</h2>
        <p>筛选范围内订单状态占比</p>
      </div>
    </div>
    <div class="distribution-list">
      <div
        v-for="row in rows"
        :key="row.status"
        class="distribution-item"
      >
        <div>
          <span>
            <i :style="{ background: statusColor(row.status) }" />
            {{ statusLabels[row.status] || (row.status === 'unknown' ? '状态未知' : row.status) }}
            <HelpTooltip
              v-if="statusDescriptions[row.status]"
              :text="statusDescriptions[row.status]"
              label="状态统计口径说明"
            />
          </span>
          <strong>
            {{ row.count }}
            <small>{{ total ? ((row.count / total) * 100).toFixed(1) : '0.0' }}%</small>
          </strong>
        </div>
        <div class="distribution-track">
          <span
            :style="{
              width: `${total ? (row.count / total) * 100 : 0}%`,
              background: statusColor(row.status),
            }"
          />
        </div>
      </div>
      <p
        v-if="!rows.length"
        class="muted"
      >
        暂无状态数据
      </p>
    </div>
  </section>
</template>
