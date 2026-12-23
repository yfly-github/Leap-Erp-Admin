<script setup lang="ts">
import { computed } from 'vue'
import { statusLabels } from '../../../utils/labels'
import type { OrderStatistics } from '../../../types/wb'

const props = defineProps<{ data: OrderStatistics['distribution']; total: number }>()
const rows = computed(() => [...props.data].sort((a, b) => b.count - a.count))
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
        v-for="(row, index) in rows"
        :key="row.status"
        class="distribution-item"
      >
        <div>
          <span>
            <i :style="{ background: ['#4263eb', '#5cb49a', '#f2b66b', '#a28bdc'][index % 4] }" />
            {{ statusLabels[row.status] || (row.status === 'unknown' ? '状态未知' : row.status) }}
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
              background: ['#4263eb', '#5cb49a', '#f2b66b', '#a28bdc'][index % 4],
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
