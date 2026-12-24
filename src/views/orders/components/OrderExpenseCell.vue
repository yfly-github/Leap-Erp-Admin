<script setup lang="ts">
import { ChevronDown } from 'lucide-vue-next'
import type { ExpenseCurrency } from '../../../types/finance'
import { expenseMetrics } from '../../../utils/expenses'
import { formatDecimalAmount } from '../../../utils/finance'
import { settlementAmountTone } from '../../../utils/settlement'

defineProps<{ currencies: ExpenseCurrency[] }>()
defineEmits<{ open: [] }>()
</script>

<template>
  <div class="order-expense-cell">
    <div
      v-for="group in currencies"
      :key="group.currency"
      class="order-expense-currency"
    >
      <div class="order-expense-line">
        <span>物流</span>
        <b class="number">
          {{
            group.totals.logistics != null
              ? formatDecimalAmount(group.totals.logistics, group.currency)
              : '未提供'
          }}
        </b>
      </div>
      <div
        v-if="settlementAmountTone(group.totals.penalty) !== 'neutral'"
        class="order-expense-line expense-penalty"
      >
        <span>罚款</span>
        <b class="number">{{ formatDecimalAmount(group.totals.penalty!, group.currency) }}</b>
      </div>
      <details class="order-fees-preview">
        <summary>
          税费及其他
          <ChevronDown :size="12" />
        </summary>
        <div
          v-for="metric in expenseMetrics.filter((metric) => metric.key !== 'logistics')"
          :key="metric.key"
          class="order-expense-line"
        >
          <span>{{ metric.label }}</span>
          <b class="number">
            {{
              group.totals[metric.key] != null
                ? formatDecimalAmount(group.totals[metric.key]!, group.currency)
                : '未提供'
            }}
          </b>
        </div>
      </details>
    </div>
    <span
      v-if="!currencies.length"
      class="muted"
    >
      待费用明细
    </span>
    <button
      type="button"
      class="text-button"
      @click="$emit('open')"
    >
      费用明细
    </button>
  </div>
</template>
