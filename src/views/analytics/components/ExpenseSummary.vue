<script setup lang="ts">
import { ChevronDown, ReceiptText } from 'lucide-vue-next'
import type { ExpenseSummary } from '../../../types/finance'
import ExpenseBreakdown from '../../../components/finance/ExpenseBreakdown.vue'
import HelpTooltip from '../../../components/common/HelpTooltip.vue'
defineProps<{ expenses?: ExpenseSummary }>()
defineEmits<{ unallocated: [] }>()
</script>

<template>
  <details class="panel expense-summary dashboard-expenses">
    <summary class="dashboard-expense-toggle">
      <span>
        <ReceiptText :size="17" />
        费用与扣款明细
      </span>
      <span class="dashboard-expense-hint">
        订单费用、未归属费用与参考税额
        <ChevronDown :size="16" />
      </span>
    </summary>
    <div class="expense-summary-body">
      <div class="expense-section-title">
        <h3>所选订单费用</h3>
        <HelpTooltip
          text="遵循顶部店铺、订单日期和状态条件。平台佣金、支付手续费已包含在商品回款中；参考税额不再重复扣减。"
        />
      </div>
      <ExpenseBreakdown :currencies="expenses?.matched || []" />
      <div class="expense-unallocated-heading">
        <div class="expense-section-title">
          <h3>未归属订单的费用</h3>
          <HelpTooltip
            :text="
              expenses?.unallocated_scope ||
              '按店铺和财务记账日期筛选，包含店铺级及未匹配到订单的费用，不分摊到具体订单。'
            "
          />
        </div>
        <button
          v-if="expenses?.unallocated.length"
          class="text-button"
          @click="$emit('unallocated')"
        >
          查看原始记录
        </button>
      </div>
      <ExpenseBreakdown
        :currencies="expenses?.unallocated || []"
        :empty-text="expenses ? '当前已同步的财务明细中，暂无未归属订单的费用。' : undefined"
      />
      <div class="expense-notes-compact">
        核算说明
        <HelpTooltip
          :text="
            [
              ...(expenses?.notes || []),
              '只汇总已返回项目，缺失金额不按零处理。参考税额和已含在回款内的费用不重复扣减。',
            ].join('\n')
          "
        />
      </div>
    </div>
  </details>
</template>
