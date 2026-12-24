<script setup lang="ts">
import { Info } from 'lucide-vue-next'
import type {
  NetAmountFilter,
  NetAmountSort,
  SettlementCounts,
  SettlementStatusFilter,
} from '../../types/settlement'

const props = defineProps<{ counts?: SettlementCounts; rangeApplied?: boolean }>()
defineEmits<{ apply: [] }>()
const status = defineModel<SettlementStatusFilter>('status', { required: true })
const amount = defineModel<NetAmountFilter>('amount', { required: true })
const currency = defineModel<string>('currency', { required: true })
const minimum = defineModel<string>('minimum', { required: true })
const maximum = defineModel<string>('maximum', { required: true })
const sort = defineModel<NetAmountSort>('sort', { required: true })
const statusOptions = [
  { value: '', label: '全部结算进度', count: 'all' },
  { value: 'pending', label: '待结算', count: 'pending' },
  { value: 'calculated', label: '已计算', count: 'calculated' },
  { value: 'incomplete', label: '明细待补齐', count: 'incomplete' },
  { value: 'syncing', label: '财务同步中', count: 'syncing' },
  { value: 'fees_only', label: '仅已记费用', count: 'fees_only' },
] as const
const amountOptions: {
  value: NetAmountFilter
  label: string
  count?: 'all' | 'positive' | 'negative' | 'zero'
}[] = [
  { value: '', label: '全部金额', count: 'all' },
  { value: 'positive', label: '大于 0', count: 'positive' },
  { value: 'negative', label: '小于 0', count: 'negative' },
  { value: 'zero', label: '等于 0', count: 'zero' },
  { value: 'range', label: '自定义区间' },
]

function amountCount(key: 'all' | 'positive' | 'negative' | 'zero' | undefined) {
  if (!key || !props.counts) return undefined
  if (key !== 'all' && props.counts.currency !== currency.value) return undefined
  return props.counts[key]
}
</script>

<template>
  <label class="order-filter-field">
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
  <label class="order-filter-field">
    <span class="order-filter-label">
      扣费后金额
      <Info
        :size="12"
        aria-hidden="true"
      >
        <title>正数、负数和零金额只比较所选币种的已计算订单，未扣采购成本。</title>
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
  <label class="order-filter-field">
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
  <label class="order-filter-field">
    <span>排序方式</span>
    <select
      v-model="sort"
      aria-label="订单金额排序"
      title="金额排序时，未结算或明细不完整的订单排在末尾"
    >
      <option value="newest">最新订单</option>
      <option value="net_desc">扣费后金额从高到低</option>
      <option value="net_asc">扣费后金额从低到高</option>
    </select>
  </label>
  <form
    v-if="amount === 'range'"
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
