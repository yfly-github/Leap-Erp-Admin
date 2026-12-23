<script setup lang="ts">
import type { ExpenseCurrency } from '../../../types/finance'
import { expenseMetrics } from '../../../utils/expenses'
import { formatDecimalAmount } from '../../../utils/finance'

defineProps<{ currencies: ExpenseCurrency[] }>()
defineEmits<{ open: [] }>()
</script>

<template>
  <div
    class="order-expense-cell"
    title="仅汇总已返回项目；税额为参考项。点击费用明细查看完整口径。"
  >
    <div
      v-for="group in currencies"
      :key="group.currency"
      class="order-expense-currency"
    >
      <span
        v-for="metric in expenseMetrics"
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
      </span>
    </div>
    <span
      v-if="!currencies.length"
      class="muted"
    >
      暂无已发布明细
    </span>
    <button
      class="text-button"
      @click="$emit('open')"
    >
      费用明细
    </button>
  </div>
</template>
