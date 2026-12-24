<script setup lang="ts">
import type { NetSettlementSummary } from '../../../types/settlement'
import { formatDecimalAmount } from '../../../utils/finance'
import { settlementAmountTone } from '../../../utils/settlement'

defineProps<{ summary?: NetSettlementSummary }>()
</script>

<template>
  <section class="panel net-settlement-panel">
    <div class="panel-heading">
      <div>
        <h2>扣费后金额 · 未扣采购成本</h2>
        <p>
          按当前店铺、时间和状态筛选 · 已计算 {{ summary?.calculated_orders || 0 }} 笔，待明细
          {{ summary?.pending_orders || 0 }} 笔
        </p>
      </div>
    </div>
    <div
      v-if="summary?.amounts.length"
      class="currency-grid"
    >
      <article
        v-for="row in summary.amounts"
        :key="row.currency"
        class="currency-card"
      >
        <span>{{ row.currency }} · {{ row.orders }} 笔订单</span>
        <strong :class="['settlement-value', settlementAmountTone(row.net_amount)]">
          {{ formatDecimalAmount(row.net_amount, row.currency) }}
        </strong>
        <p>
          销售减退货结算
          <b>{{ formatDecimalAmount(row.payout_amount, row.currency) }}</b>
        </p>
        <p>
          另扣费用
          <b>{{ formatDecimalAmount(row.fee_amount, row.currency) }}</b>
        </p>
        <small>
          正数 {{ row.positive_orders }} 笔 · 负数 {{ row.negative_orders }} 笔 · 零
          {{ row.zero_orders }} 笔
        </small>
      </article>
    </div>
    <p
      v-else-if="summary && !summary.calculated_orders && !summary.pending_orders"
      class="settlement-empty"
    >
      当前筛选范围没有订单，可调整结算进度或金额条件。
    </p>
    <p
      v-else
      class="settlement-empty"
    >
      暂无明细完整的订单金额，请同步财务明细后查看。
    </p>
    <div class="panel-footnote settlement-summary-note">
      已包含订单物流、罚款等另扣费用，未扣采购成本，未分摊店铺级费用。后续账单调整会更新结果。
      <span v-if="summary?.fees_only_orders">
        其中 {{ summary.fees_only_orders }} 笔当前仅有已记费用。
      </span>
    </div>
  </section>
</template>
