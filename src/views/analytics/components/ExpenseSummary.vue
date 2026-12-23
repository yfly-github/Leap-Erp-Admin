<script setup lang="ts">
import type { ExpenseSummary } from '../../../types/finance'
import ExpenseBreakdown from '../../../components/finance/ExpenseBreakdown.vue'

defineProps<{ expenses?: ExpenseSummary }>()
defineEmits<{ unallocated: [] }>()
</script>

<template>
  <section class="panel expense-summary">
    <div class="panel-heading">
      <div>
        <h2>税费、物流与其他费用</h2>
        <p>已发布财务日报 · 按币种汇总，参考税额单独列示</p>
      </div>
    </div>
    <div class="expense-summary-body">
      <h3>所选订单费用</h3>
      <p class="field-help">遵循顶部店铺、下单或签收时间、订单状态筛选条件。</p>
      <ExpenseBreakdown :currencies="expenses?.matched || []" />
      <div class="expense-unallocated-heading">
        <h3>未归属订单的费用（含店铺级）</h3>
        <button
          v-if="expenses?.unallocated.length"
          class="text-button"
          @click="$emit('unallocated')"
        >
          查看原始费用记录
        </button>
      </div>
      <p class="field-help">
        {{ expenses?.unallocated_scope || '按店铺和财务记账日期筛选，不分摊到具体订单。' }}
      </p>
      <ExpenseBreakdown :currencies="expenses?.unallocated || []" />
      <ul class="expense-notes">
        <li
          v-for="note in expenses?.notes || []"
          :key="note"
        >
          {{ note }}
        </li>
        <li>小计仅汇总已返回项目；佣金、参考税额和其他费用不合并成总扣费，避免重复计算。</li>
      </ul>
    </div>
  </section>
</template>
