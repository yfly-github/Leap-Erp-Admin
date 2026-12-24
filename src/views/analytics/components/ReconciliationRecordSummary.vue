<script setup lang="ts">
import type { ReconciliationRecordsMeta } from '../../../types/reconciliation'
import HelpTooltip from '../../../components/common/HelpTooltip.vue'
import ReconciliationMoney from './ReconciliationMoney.vue'
withDefaults(
  defineProps<{
    meta: ReconciliationRecordsMeta & { group_count?: number }
    label?: string
    help?: string
    groupUnit?: string
    showNet?: boolean
  }>(),
  {
    label: '收支合计',
    groupUnit: '笔订单',
    showNet: true,
    help: '汇总当前明细范围下的全部分页记录，不是本页小计。缺少金额时不按零处理。',
  },
)
</script>

<template>
  <section
    class="recon-record-summary"
    aria-label="当前明细筛选合计"
  >
    <div>
      <span>
        {{ label }}
        <HelpTooltip :text="help" />
      </span>
      <ReconciliationMoney
        v-if="showNet"
        :value="meta.summary.net_amount"
        :currency="meta.summary.currency"
      />
    </div>
    <p>
      <span class="recon-record-count">
        <template v-if="meta.group_count !== undefined">
          <strong>{{ meta.group_count }}</strong>
          {{ groupUnit }} ·
        </template>
        {{ meta.summary.rows }}
        <template v-if="meta.summary.rows !== meta.unfiltered_total">
          / {{ meta.unfiltered_total }}
        </template>
        条收支明细
      </span>
      <span>
        结算回款
        <ReconciliationMoney
          :value="meta.summary.payout_amount"
          :currency="meta.summary.currency"
          muted
        />
      </span>
      <span>
        另扣费用
        <ReconciliationMoney
          :value="meta.summary.fee_amount"
          :currency="meta.summary.currency"
          deduction
        />
      </span>
    </p>
    <small v-if="meta.summary.missing_fields">部分记录金额待补全，小计暂不可计算。</small>
  </section>
</template>
