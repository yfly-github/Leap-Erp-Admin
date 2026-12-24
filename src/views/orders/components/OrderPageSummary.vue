<script setup lang="ts">
import { computed } from 'vue'
import type { NetSettlementSummary } from '../../../types/settlement'
import { formatDecimalAmount } from '../../../utils/finance'
import { settlementAmountTone } from '../../../utils/settlement'
import HelpTooltip from '../../../components/common/HelpTooltip.vue'

const props = defineProps<{ count: number; summary: NetSettlementSummary }>()
const explanation = computed(() =>
  [
    '只统计本页显示的 ' + props.count + ' 笔订单；翻页、切换每页条数或筛选后重新计算。',
    '已计算 ' +
      props.summary.calculated_orders +
      ' 笔，其中仅已记费用 ' +
      props.summary.fees_only_orders +
      ' 笔。',
    '待结算或明细待补 ' + props.summary.pending_orders + ' 笔暂未计入金额，不按零元处理。',
    ...props.summary.amounts.map((row) => row.currency + '：' + row.orders + ' 笔参与计算。'),
    '销售回款－退款冲减－费用＝扣费后金额；只计入全部币种明细完整的订单。',
    '不同币种分别小计，佣金、支付手续费和参考税额不重复扣除。',
    '未扣采购成本及未归属订单的店铺公共费用。',
  ].join('\n'),
)
const metrics = [
  { key: 'sales_settlement', label: '销售回款' },
  { key: 'return_settlement', label: '退款冲减' },
  { key: 'fee_amount', label: '费用' },
  { key: 'net_amount', label: '扣费后' },
] as const
</script>

<template>
  <div
    class="order-page-summary"
    aria-live="polite"
  >
    <div class="order-page-summary-counts">
      <strong>本页小计</strong>
      <HelpTooltip
        :text="explanation"
        label="本页小计说明"
      />
      <span>{{ count }} 笔</span>
      <span>已计算 {{ summary.calculated_orders }}</span>
      <span>待结算/待补 {{ summary.pending_orders }}</span>
    </div>
    <div
      v-if="summary.amounts.length"
      class="order-page-summary-currencies"
    >
      <div
        v-for="row in summary.amounts"
        :key="row.currency"
        class="order-page-summary-values"
      >
        <span
          v-for="metric in metrics"
          :key="metric.key"
          class="order-page-summary-metric"
        >
          <span>{{ metric.label }}</span>
          <b
            :class="
              metric.key === 'net_amount'
                ? ['settlement-value', settlementAmountTone(row.net_amount)]
                : ''
            "
          >
            {{ formatDecimalAmount(row[metric.key], row.currency) }}
          </b>
        </span>
      </div>
    </div>
    <span
      v-else
      class="order-page-summary-empty"
    >
      暂无可计算金额
    </span>
  </div>
</template>
