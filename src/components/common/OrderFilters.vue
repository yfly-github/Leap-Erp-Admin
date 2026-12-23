<script setup lang="ts">
import DateRangePicker from './date-range/DateRangePicker.vue'
import { statusLabels, supplierLabels } from '../../utils/labels'

const startDate = defineModel<string>('startDate', { required: true })
const endDate = defineModel<string>('endDate', { required: true })
const status = defineModel<string>('status', { required: true })
const supplierStatus = defineModel<string>('supplierStatus', { required: true })
const timeField = defineModel<'ordered_at' | 'signed_at'>('timeField', { default: 'ordered_at' })
</script>

<template>
  <div class="order-filters polished-filters">
    <div
      class="time-dimension"
      role="group"
      aria-label="时间类型"
    >
      <button
        :class="{ active: timeField === 'ordered_at' }"
        :aria-pressed="timeField === 'ordered_at'"
        @click="timeField = 'ordered_at'"
      >
        下单时间
      </button>
      <button
        :class="{ active: timeField === 'signed_at' }"
        :aria-pressed="timeField === 'signed_at'"
        @click="timeField = 'signed_at'"
      >
        签收时间
      </button>
    </div>
    <DateRangePicker
      v-model:start="startDate"
      v-model:end="endDate"
    />
    <div class="status-filter-group">
      <select
        v-model="status"
        aria-label="WB 订单状态"
      >
        <option value="">全部 WB 状态</option>
        <option
          v-for="(label, key) in statusLabels"
          :key="key"
          :value="key"
        >
          {{ label }}
        </option>
      </select>
      <select
        v-model="supplierStatus"
        aria-label="商家订单状态"
      >
        <option value="">全部商家状态</option>
        <option
          v-for="(label, key) in supplierLabels"
          :key="key"
          :value="key"
        >
          {{ label }}
        </option>
      </select>
    </div>
  </div>
</template>
