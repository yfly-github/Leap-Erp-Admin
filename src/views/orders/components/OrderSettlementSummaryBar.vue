<script setup lang="ts">
import type { NetSettlementSummary } from '../../../types/settlement'
import { formatDecimalAmount } from '../../../utils/finance'
import { settlementAmountTone } from '../../../utils/settlement'

defineProps<{ total: number; summary?: NetSettlementSummary }>()
</script>

<template>
  <div
    class="order-settlement-summary"
    aria-live="polite"
  >
    <div class="order-summary-counts">
      <strong>
        筛选结果
        <b>{{ total.toLocaleString() }}</b>
        笔
      </strong>
      <span v-if="summary">
        已计算 {{ summary.calculated_orders }} · 待明细 {{ summary.pending_orders }}
      </span>
    </div>
    <div
      v-if="summary?.amounts.length"
      class="order-summary-amounts"
    >
      <span
        class="order-summary-caption"
        title="未扣采购成本，未分摊未归属订单的店铺费用"
      >
        扣费后合计
      </span>
      <b
        v-for="row in summary.amounts"
        :key="row.currency"
        :class="['settlement-value', settlementAmountTone(row.net_amount)]"
      >
        {{ formatDecimalAmount(row.net_amount, row.currency) }}
      </b>
    </div>
  </div>
</template>
