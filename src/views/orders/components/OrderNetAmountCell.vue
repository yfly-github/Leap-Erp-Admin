<script setup lang="ts">
import type { OrderSettlement } from '../../../types/settlement'
import { formatDecimalAmount } from '../../../utils/finance'
import { settlementAmountTone, settlementStateLabels } from '../../../utils/settlement'

defineProps<{ settlement?: OrderSettlement }>()
defineEmits<{ open: [] }>()
</script>

<template>
  <div class="order-net-cell">
    <small
      v-if="settlement?.status === 'incomplete'"
      class="settlement-incomplete-label"
    >
      明细待补齐
    </small>
    <div
      v-for="row in settlement?.currencies || []"
      :key="row.currency"
      class="order-net-currency"
    >
      <strong :class="['settlement-value', settlementAmountTone(row.net_amount)]">
        {{
          row.net_amount != null
            ? formatDecimalAmount(row.net_amount, row.currency)
            : row.currency + ' 待确认'
        }}
      </strong>
      <small class="cell-sub">{{ settlementStateLabels[row.state] }}</small>
    </div>
    <span
      v-if="!settlement?.currencies.length"
      class="muted"
    >
      {{
        settlement?.pending_event === 'sale_unbilled'
          ? '已成交 · 待出账'
          : settlement?.pending_event === 'return_unbilled'
            ? '已退货 · 待冲回'
            : '待结算'
      }}
    </span>
    <small
      v-if="
        !settlement?.currencies.length &&
        (settlement?.sync_status === 'running' || settlement?.sync_status === 'queued')
      "
      class="cell-sub"
    >
      财务同步中
    </small>
    <button
      type="button"
      class="text-button"
      @click="$emit('open')"
    >
      收支明细
    </button>
  </div>
</template>
