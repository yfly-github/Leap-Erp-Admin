<script setup lang="ts">
import type { ExpenseCurrency } from '../../types/finance'
import { formatDecimalAmount } from '../../utils/finance'
import { expenseMetrics } from '../../utils/expenses'

withDefaults(defineProps<{ currencies: ExpenseCurrency[]; emptyText?: string }>(), {
  emptyText: '暂无可匹配的已发布费用明细，请先同步财务数据。',
})
</script>

<template>
  <div class="expense-breakdown">
    <section
      v-for="group in currencies"
      :key="group.currency"
      class="expense-currency"
    >
      <div class="finance-currency-label">
        {{ group.currency }}
        <small>{{ group.rows }} 条已发布财务明细</small>
      </div>
      <div class="expense-metrics">
        <div
          v-for="metric in expenseMetrics"
          :key="metric.key"
          class="expense-metric"
        >
          <span>{{ metric.label }}</span>
          <strong>
            {{
              group.totals[metric.key] != null
                ? formatDecimalAmount(group.totals[metric.key]!, group.currency)
                : '未提供'
            }}
          </strong>
        </div>
      </div>
      <details class="expense-details">
        <summary>查看费用项目与数据覆盖情况</summary>
        <div class="table-scroll">
          <table>
            <thead>
              <tr>
                <th>费用项目</th>
                <th class="right">金额</th>
                <th>说明</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="item in group.items"
                :key="item.field"
              >
                <td :title="item.field">{{ item.label }}</td>
                <td class="right number">
                  {{
                    item.amount != null
                      ? formatDecimalAmount(item.amount, group.currency)
                      : '未提供'
                  }}
                </td>
                <td class="muted">
                  <span v-if="item.reference">参考项，单独列示</span>
                  <span v-else-if="item.included_in_payout">已体现在商品回款中</span>
                  <span v-else>报表原始符号</span>
                  <small
                    v-if="item.missing_rows"
                    class="cell-sub"
                  >
                    {{ item.missing_rows }} / {{ group.rows }} 条未提供此字段
                  </small>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </details>
    </section>
    <p
      v-if="!currencies.length"
      class="field-help expense-empty"
    >
      {{ emptyText }}
    </p>
  </div>
</template>
