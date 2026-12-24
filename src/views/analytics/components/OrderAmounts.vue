<script setup lang="ts">
import type { Order, OrderStatistics } from '../../../types/wb'
import HelpTooltip from '../../../components/common/HelpTooltip.vue'
import { formatMoney } from '../../../utils/format'
defineProps<{ amounts: OrderStatistics['amounts'] }>()
function amount(value: number, code: number | null) {
  return formatMoney({ price: value, currencyCode: code || 0 } as Order)
}
</script>

<template>
  <section class="panel order-amount-strip">
    <h2>
      下单金额
      <HelpTooltip
        text="所选 FBS 订单的原币金额，签收金额是当前已签收订单的原币金额。不以商品现价回算，不同币种不相加，不代表结算收入或账户余额。"
      />
    </h2>
    <div
      v-for="row in amounts"
      :key="row.currency_code || 'unknown'"
      class="order-amount-row"
    >
      <strong>{{ amount(row.amount_minor, row.currency_code) }}</strong>
      <span>签收 {{ amount(row.sold_amount_minor, row.currency_code) }}</span>
      <small>{{ row.priced_count }} / {{ row.count }} 笔含金额</small>
    </div>
    <span
      v-if="!amounts.length"
      class="muted"
    >
      暂无订单金额
    </span>
  </section>
</template>
