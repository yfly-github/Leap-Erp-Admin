<script setup lang="ts">
import { computed } from 'vue'
import { CheckCircle2, ChevronDown, CircleAlert, Clock3, Store } from 'lucide-vue-next'
import HelpTooltip from '../../../components/common/HelpTooltip.vue'
import type { ReconciliationGroup } from '../../../types/reconciliation'
import { formatDate } from '../../../utils/format'
import { formatDecimalAmount } from '../../../utils/finance'
import { isZeroAmount } from '../../../utils/reconciliation'
import ReconciliationMoney from './ReconciliationMoney.vue'

const props = defineProps<{ group: ReconciliationGroup }>()
defineEmits<{ inspectOutside: [] }>()
const hasOutside = computed(() =>
  props.group.categories.some((category) => category.key === 'outside'),
)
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
    <div class="recon-selected-balance">
      <span>
        所选订单核算
        <HelpTooltip
          text="当前共用时间范围内已核算订单的结算回款减另扣费用，未扣采购成本。暂无已核算收支表示尚无可纳入的流水，不代表收益为零。完整收支在下方按订单汇总。"
        />
      </span>
      <span
        v-if="group.selected_rows === 0"
        class="recon-no-posted-income"
      >
        暂无已核算收支
      </span>
      <ReconciliationMoney
        v-else
        :value="group.selected_net"
        :currency="group.currency"
      />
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
      <button
        v-if="hasOutside"
        type="button"
        class="recon-outside-link"
        aria-label="查看范围外订单收支"
        @click="$emit('inspectOutside')"
      >
        查看范围外订单
      </button>
    </div>
    <p
      v-if="!resolved"
      class="recon-overview-warning"
    >
      {{ group.balance_error || '请先补齐数据或核查差额，再确认是否对平。' }}
    </p>
  </section>
  <details
    class="recon-verification"
    :open="!resolved"
  >
    <summary>
      <span>差额说明与对账依据</span>
      <span class="recon-verification-hint">
        <template v-if="group.categories.length">{{ group.categories.length }} 项差额构成</template>
        <template v-else>{{ reportsMatch ? '报表金额一致' : '查看核验结果' }}</template>
        <ChevronDown :size="14" />
      </span>
    </summary>
    <div class="recon-verification-body">
      <section
        v-if="group.categories.length"
        class="recon-differences"
      >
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
      <div class="recon-verification-title">
        <span>账本与 WB 报表核对</span>
        <span :class="['recon-check-label', { matched: reportsMatch }]">
          {{ reportsMatch ? '金额一致' : '待核验' }}
        </span>
      </div>
      <dl class="recon-key-values">
        <dt>WB 当前余额</dt>
        <dd>{{ money(group.account_balance) }}</dd>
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
      <div class="recon-period">
        <span>
          报表 {{ group.report_date_from || '未知' }} — {{ group.report_date_to || '未知' }}
        </span>
        <span>
          <Clock3 :size="12" />
          余额更新 {{ formatDate(group.balance_at) }}
        </span>
      </div>
    </div>
  </details>
</template>
