<script setup lang="ts">
import { computed } from 'vue'
import type { NetSettlementSummary } from '../../../types/settlement'
import { formatDecimalAmount } from '../../../utils/finance'
import { settlementAmountTone } from '../../../utils/settlement'
import HelpTooltip from '../../../components/common/HelpTooltip.vue'

const props = defineProps<{ total: number; summary?: NetSettlementSummary }>()
type SummaryAmount = NetSettlementSummary['amounts'][number]

const countExplanation = computed(() => {
  const lines = ['当前店铺和筛选条件下的全部订单，包含所有分页。']
  if (props.summary) {
    lines.push(
      '已计算 ' +
        props.summary.calculated_orders +
        ' 笔，其中仅已记费用 ' +
        props.summary.fees_only_orders +
        ' 笔。',
      '待结算或明细待补 ' + props.summary.pending_orders + ' 笔，暂未计入金额合计，不按零元处理。',
    )
  }
  return lines.join('\n')
})

function amountExplanation(row: SummaryAmount) {
  return [
    row.currency + ' 共 ' + row.orders + ' 笔订单参与计算，覆盖当前筛选的全部分页。',
    '扣费后金额＝销售结算－退货结算－物流、罚款及其他未包含在结算中的扣费。',
    '佣金、支付手续费及参考税额不重复扣除。',
    '包含仅已记费用的订单；待结算或明细不完整的订单暂未计入。',
    '不同币种分别合计；未扣采购成本及未归属订单的店铺公共费用。',
  ].join('\n')
}
</script>

<template>
  <div
    class="order-settlement-summary"
    aria-live="polite"
  >
    <div class="order-summary-counts">
      <strong>
        筛选结果
        <HelpTooltip
          :text="countExplanation"
          label="查看筛选结果说明"
        />
        <b>{{ total.toLocaleString() }}</b>
        笔
      </strong>
      <template v-if="summary">
        <span>已计算 {{ summary.calculated_orders }} 笔</span>
        <span>待结算/待补 {{ summary.pending_orders }} 笔</span>
      </template>
    </div>
    <div class="order-summary-totals">
      <span class="order-summary-caption">扣费后合计</span>
      <div
        v-if="summary?.amounts.length"
        class="order-summary-amounts"
      >
        <span
          v-for="row in summary.amounts"
          :key="row.currency"
          class="order-summary-total"
        >
          <HelpTooltip
            :text="amountExplanation(row)"
            :label="row.currency + ' 扣费后合计说明'"
          />
          <b :class="['settlement-value', settlementAmountTone(row.net_amount)]">
            {{ formatDecimalAmount(row.net_amount, row.currency) }}
          </b>
        </span>
      </div>
      <span
        v-else
        class="muted"
      >
        暂无可计算金额
      </span>
    </div>
  </div>
</template>
