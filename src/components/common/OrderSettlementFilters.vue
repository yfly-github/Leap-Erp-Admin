<script setup lang="ts">
import { Info } from 'lucide-vue-next'
import {
  settlementStatusOptions as statusOptions,
  netAmountOptions as amountOptions,
  netSortOptions,
} from '../../utils/orderFilterOptions'
import type {
  NetAmountFilter,
  NetAmountSort,
  SettlementCounts,
  SettlementStatusFilter,
} from '../../types/settlement'

const props = withDefaults(
  defineProps<{
    counts?: SettlementCounts
    rangeApplied?: boolean
    section?: 'all' | 'primary' | 'advanced'
  }>(),
  { section: 'all' },
)
defineEmits<{ apply: [] }>()
const status = defineModel<SettlementStatusFilter>('status', { required: true })
const amount = defineModel<NetAmountFilter>('amount', { required: true })
const currency = defineModel<string>('currency', { required: true })
const minimum = defineModel<string>('minimum', { required: true })
const maximum = defineModel<string>('maximum', { required: true })
const sort = defineModel<NetAmountSort>('sort', { required: true })
function amountCount(key: 'all' | 'positive' | 'negative' | 'nonzero' | 'zero' | undefined) {
  if (!key || !props.counts) return undefined
  if (key !== 'all' && props.counts.currency !== currency.value) return undefined
  return props.counts[key]
}
</script>

<template>
  <label
    v-if="section !== 'advanced'"
    class="order-filter-field"
  >
    <span class="order-filter-label">
      结算进度
      <Info
        :size="12"
        aria-hidden="true"
      >
        <title>待结算指暂无可匹配账单；明细待补齐指已有账单但字段不完整。</title>
      </Info>
    </span>
    <select
      v-model="status"
      aria-label="结算进度"
    >
      <option
        v-for="option in statusOptions"
        :key="option.value"
        :value="option.value"
      >
        {{ option.label }}{{ counts ? '（' + counts[option.count] + '）' : '' }}
      </option>
    </select>
  </label>
  <label
    v-if="section !== 'advanced'"
    class="order-filter-field"
  >
    <span class="order-filter-label">
      扣费后金额 · {{ currency }}
      <Info
        :size="12"
        aria-hidden="true"
      >
        <title>正数、负数、非零和零金额只比较所选币种的已计算订单，未扣采购成本。</title>
      </Info>
    </span>
    <select
      v-model="amount"
      aria-label="扣费后金额筛选"
    >
      <option
        v-for="option in amountOptions"
        :key="option.value"
        :value="option.value"
      >
        {{ option.label
        }}{{ amountCount(option.count) != null ? '（' + amountCount(option.count) + '）' : '' }}
      </option>
    </select>
  </label>
  <label
    v-if="section !== 'primary'"
    class="order-filter-field"
  >
    <span>金额币种</span>
    <select
      v-model="currency"
      aria-label="扣费后金额币种"
    >
      <option value="CNY">人民币 CNY</option>
      <option value="RUB">卢布 RUB</option>
      <option value="USD">美元 USD</option>
      <option value="KZT">坚戈 KZT</option>
    </select>
  </label>
  <label
    v-if="section !== 'primary'"
    class="order-filter-field"
  >
    <span>排序方式</span>
    <select
      v-model="sort"
      aria-label="订单金额排序"
      title="金额排序时，未结算或明细不完整的订单排在末尾"
    >
      <option
        v-for="option in netSortOptions"
        :key="option.value"
        :value="option.value"
      >
        {{ option.label }}
      </option>
    </select>
  </label>
  <form
    v-if="section !== 'advanced' && amount === 'range'"
    class="net-range-inputs"
    @submit.prevent="$emit('apply')"
  >
    <span class="net-range-label">自定义金额 · {{ currency }}</span>
    <div class="net-range-fields">
      <input
        v-model="minimum"
        type="text"
        inputmode="decimal"
        placeholder="最低金额"
        aria-label="最低扣费后金额"
      />
      <span>—</span>
      <input
        v-model="maximum"
        type="text"
        inputmode="decimal"
        placeholder="最高金额"
        aria-label="最高扣费后金额"
      />
    </div>
    <button
      type="submit"
      class="btn primary"
    >
      应用区间
    </button>
    <small
      :class="['net-range-status', { applied: rangeApplied }]"
      role="status"
    >
      {{ rangeApplied ? '已应用，包含上下限' : '未应用 · 可输入负数，填写后点击应用' }}
    </small>
  </form>
</template>
