<script setup lang="ts">
import { RotateCcw } from 'lucide-vue-next'
import DateRangePicker from './date-range/DateRangePicker.vue'
import { statusLabels, supplierLabels } from '../../utils/labels'

defineEmits<{ reset: [] }>()
const startDate = defineModel<string>('startDate', { required: true })
const endDate = defineModel<string>('endDate', { required: true })
const status = defineModel<string>('status', { required: true })
const supplierStatus = defineModel<string>('supplierStatus', { required: true })
const timeField = defineModel<'ordered_at' | 'signed_at'>('timeField', { default: 'ordered_at' })
</script>

<template>
  <div class="order-filter-panel">
    <div class="order-filter-topline">
      <slot name="search" />
      <div class="order-filter-dates">
        <select
          v-model="timeField"
          aria-label="时间类型"
          class="order-time-select"
        >
          <option value="ordered_at">下单时间</option>
          <option value="signed_at">签收时间</option>
        </select>
        <DateRangePicker
          v-model:start="startDate"
          v-model:end="endDate"
        />
      </div>
      <div class="order-filter-actions">
        <button
          type="button"
          class="btn order-filter-reset"
          aria-label="重置订单筛选"
          @click="$emit('reset')"
        >
          <RotateCcw :size="14" />
          重置
        </button>
        <slot name="actions" />
      </div>
    </div>
    <div class="order-filter-grid">
      <label class="order-filter-field">
        <span>WB 订单状态</span>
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
      </label>
      <label class="order-filter-field">
        <span>商家订单状态</span>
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
      </label>
      <slot />
    </div>
  </div>
</template>
