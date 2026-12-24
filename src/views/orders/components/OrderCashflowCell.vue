<script setup lang="ts">
import type { OrderSettlement } from '../../../types/settlement'
import { formatDecimalAmount } from '../../../utils/finance'
defineProps<{ settlement?: OrderSettlement }>()
</script>

<template>
  <div class="order-cashflow-cell">
    <div
      v-for="row in settlement?.currencies || []"
      :key="row.currency"
    >
      <div>
        <span>销售回款</span>
        <b>
          {{
            row.sales_settlement == null
              ? '待明细'
              : formatDecimalAmount(row.sales_settlement, row.currency)
          }}
        </b>
      </div>
      <div>
        <span>退款冲减</span>
        <b>
          {{
            row.return_settlement == null
              ? '待明细'
              : formatDecimalAmount(row.return_settlement, row.currency)
          }}
        </b>
      </div>
    </div>
    <span
      v-if="!settlement?.currencies.length"
      class="muted"
    >
      待发布明细
    </span>
  </div>
</template>
