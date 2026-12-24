<script setup lang="ts">
import { computed } from 'vue'
import { ArrowRight, CheckCircle2, ChevronDown, CircleAlert, Clock3, Store } from 'lucide-vue-next'
import HelpTooltip from '../../../components/common/HelpTooltip.vue'
import type { ReconciliationGroup } from '../../../types/reconciliation'
import { formatDate } from '../../../utils/format'
import { formatDecimalAmount } from '../../../utils/finance'
import { isZeroAmount } from '../../../utils/reconciliation'
import ReconciliationMoney from './ReconciliationMoney.vue'

const props = defineProps<{ group: ReconciliationGroup }>()
const resolved = computed(() => props.group.status === 'explained')
const status = computed(() =>
  resolved.value
    ? isZeroAmount(props.group.difference)
      ? '账面已对平'
      : '差额已解释'
    : props.group.status === 'incomplete'
      ? '数据待补全'
      : '存在未解释差额',
)
const reportsMatch = computed(
  () =>
    props.group.report_missing_count === 0 &&
    props.group.report_mismatched_count === 0 &&
    isZeroAmount(props.group.report_difference),
)
const deductions = [
  { key: 'logistics_amount', label: '物流费用' },
  { key: 'penalty_amount', label: '罚款' },
  { key: 'other_fee_amount', label: '其他费用' },
] as const
function money(value: string | null) {
  return value === null ? '待补全' : formatDecimalAmount(value, props.group.currency)
}
</script>

<template>
  <section class="recon-overview">
    <div class="recon-overview-heading">
      <span class="recon-shop">
        <Store :size="14" />
        {{ group.store_name }}
        <small>{{ group.currency }}</small>
      </span>
      <span :class="['recon-result', { resolved }]">
        <CheckCircle2
          v-if="resolved"
          :size="14"
        />
        <CircleAlert
          v-else
          :size="14"
        />
        {{ status }}
      </span>
    </div>
    <div class="recon-balance-pair">
      <div>
        <span>所选订单核算</span>
        <ReconciliationMoney
          :value="group.selected_net"
          :currency="group.currency"
        />
      </div>
      <ArrowRight
        class="recon-balance-arrow"
        :size="18"
      />
      <div>
        <span>WB 账户余额</span>
        <strong>{{ money(group.account_balance) }}</strong>
      </div>
    </div>
    <div class="recon-difference-pair">
      <span>
        范围差额
        <HelpTooltip
          text="WB 账户余额与当前筛选订单核算金额的差，可由范围外订单或其他已发布收支解释。"
        />
        <ReconciliationMoney
          :value="group.difference"
          :currency="group.currency"
          muted
        />
      </span>
      <span>
        未解释差额
        <HelpTooltip
          text="WB 账户余额减全店已同步账本净额。缺少金额时不按零处理，系统不会自动把差额分摊到订单。"
        />
        <ReconciliationMoney
          :value="group.unexplained_amount"
          :currency="group.currency"
          :muted="isZeroAmount(group.unexplained_amount)"
        />
      </span>
    </div>
    <p
      v-if="!resolved"
      class="recon-overview-warning"
    >
      {{ group.balance_error || '请先补齐数据或核查差额，再确认是否对平。' }}
    </p>
  </section>
  <div class="recon-period">
    <span>报表 {{ group.report_date_from || '未知' }} — {{ group.report_date_to || '未知' }}</span>
    <span>
      <Clock3 :size="12" />
      余额更新 {{ formatDate(group.balance_at) }}
    </span>
  </div>
  <details class="recon-report-check">
    <summary>
      <span>账本与 WB 报表核对</span>
      <span :class="['recon-check-label', { matched: reportsMatch }]">
        {{ reportsMatch ? '金额一致' : '待核验' }}
        <ChevronDown :size="14" />
      </span>
    </summary>
    <dl class="recon-key-values">
      <dt>全店已同步账本净额</dt>
      <dd>{{ money(group.ledger_net) }}</dd>
      <dt>WB 报表应付合计</dt>
      <dd>{{ money(group.report_net) }}</dd>
      <dt>报表减明细差额</dt>
      <dd>{{ money(group.report_difference) }}</dd>
    </dl>
    <p
      v-if="group.report_missing_count || group.report_mismatched_count"
      class="recon-hint"
    >
      {{ group.report_missing_count || 0 }} 份报表待补明细，{{
        group.report_mismatched_count || 0
      }}
      份报表金额存在差异。
    </p>
  </details>
  <section
    v-if="group.categories.length"
    class="recon-differences"
  >
    <h3>
      差额构成
      <HelpTooltip
        text="范围外与未关联收支单独列出，保留其原始订单和报表记录，不重复计入所选订单金额。"
      />
    </h3>
    <article
      v-for="category in group.categories"
      :key="category.key"
      class="recon-difference-card"
    >
      <div class="recon-category-heading">
        <strong>{{ category.label }}</strong>
        <ReconciliationMoney
          :value="category.net_amount"
          :currency="group.currency"
        />
      </div>
      <p>{{ category.order_references }} 笔订单参考 · {{ category.rows }} 条财务明细</p>
      <div class="recon-category-metrics">
        <div>
          <span>商品结算回款</span>
          <ReconciliationMoney
            :value="category.payout_amount"
            :currency="group.currency"
          />
        </div>
        <div
          v-for="item in deductions"
          :key="item.key"
        >
          <span>{{ item.label }}</span>
          <ReconciliationMoney
            :value="category[item.key]"
            :currency="group.currency"
            deduction
          />
        </div>
      </div>
    </article>
  </section>
</template>
