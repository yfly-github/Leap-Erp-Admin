<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import HelpTooltip from '../../../components/common/HelpTooltip.vue'
import type { OrderStatistics } from '../../../types/wb'
import { deductionImpact, formatDecimalAmount } from '../../../utils/finance'
import { settlementAmountTone } from '../../../utils/settlement'

const props = defineProps<{ finance?: OrderStatistics['finance'] }>()
const currency = ref('CNY')
const currencies = computed(() =>
  [
    ...new Set([
      ...(props.finance?.amounts.map((row) => row.currency) || []),
      ...(props.finance?.net_settlement?.amounts.map((row) => row.currency) || []),
    ]),
  ].sort((a, b) => (a === b ? 0 : a === 'CNY' ? -1 : b === 'CNY' ? 1 : a.localeCompare(b))),
)
watch(
  currencies,
  (values) => {
    if (values.length && !values.includes(currency.value)) currency.value = values[0]
  },
  { immediate: true },
)
const report = computed(() => props.finance?.amounts.find((row) => row.currency === currency.value))
const summary = computed(() => props.finance?.net_settlement)
const net = computed(() => summary.value?.amounts.find((row) => row.currency === currency.value))
const feeImpact = computed(() => deductionImpact(net.value?.fee_amount))
const active = computed(() =>
  props.finance?.sync.some((row) => ['queued', 'running'].includes(row.status)),
)
const failures = computed(() => props.finance?.sync.filter((row) => row.status === 'failed') || [])
const metrics = [
  {
    key: 'sales_amount',
    label: '销售金额',
    help: '所选订单匹配到的已发布销售明细金额，不是下单总额。',
  },
  {
    key: 'payout_amount',
    label: '商品结算回款',
    help: '所选订单的 forPay 销售减退货。已包含平台佣金和支付手续费，尚未减物流等另扣费用；不表示已提现。',
  },
  {
    key: 'refund_amount',
    label: '退款金额',
    help: '所选订单已发布财务日报中的退货金额；尚未记账的退款不计入。',
  },
] as const
</script>

<template>
  <section class="panel financial-overview">
    <div class="dashboard-panel-heading">
      <h2>
        所选订单核算
        <HelpTooltip
          text="跟随上方店铺、订单时间与状态筛选。仅核算精确匹配到订单的已发布明细，不等于全店账户余额。"
        />
      </h2>
      <select
        v-if="currencies.length > 1"
        v-model="currency"
        aria-label="订单核算币种"
      >
        <option
          v-for="code in currencies"
          :key="code"
          :value="code"
        >
          {{ code }}
        </option>
      </select>
      <span
        v-else
        class="dashboard-meta"
      >
        {{ currency }}
      </span>
    </div>
    <div class="financial-net">
      <div class="financial-net-label">
        扣费后金额
        <HelpTooltip
          text="销售结算减退货结算，再减物流、罚款等另扣费用。未扣采购成本，未分摊无法归属订单的店铺费用。当前仅有费用的订单会计入负数；缺少明细的订单不按零计算。"
        />
      </div>
      <strong :class="['settlement-value', net ? settlementAmountTone(net.net_amount) : '']">
        {{ net ? formatDecimalAmount(net.net_amount, currency) : '—' }}
      </strong>
      <span class="financial-net-caption">
        未扣采购成本 · 已计算 {{ summary?.calculated_orders ?? '—' }} 笔 · 待明细
        {{ summary?.pending_orders ?? '—' }} 笔
      </span>
      <div
        v-if="net"
        class="financial-equation"
      >
        <span>
          结算回款
          <b>{{ formatDecimalAmount(net.payout_amount, currency) }}</b>
        </span>
        <span>
          另扣费用
          <b :class="['financial-fee-impact', settlementAmountTone(feeImpact)]">
            {{ feeImpact === null ? '—' : formatDecimalAmount(feeImpact, currency) }}
          </b>
        </span>
      </div>
    </div>
    <div class="financial-metric-row">
      <div
        v-for="metric in metrics"
        :key="metric.key"
      >
        <span>
          {{ metric.label }}
          <HelpTooltip :text="metric.help" />
        </span>
        <strong>{{ report ? formatDecimalAmount(report[metric.key], currency) : '—' }}</strong>
      </div>
    </div>
    <div class="financial-status">
      <span>
        {{
          active
            ? '财务明细正在同步，核算金额暂不完整'
            : report
              ? report.rows + ' 条已匹配财务明细'
              : '尚无可匹配的财务明细'
        }}
      </span>
      <span v-if="summary?.fees_only_orders">
        仅记费用 {{ summary.fees_only_orders }} 笔
        <HelpTooltip
          text="这部分订单当前只有已发布的费用，后续销售、退货或调整明细可能改变核算结果。"
        />
      </span>
      <span
        v-if="failures.length"
        class="account-error"
      >
        同步失败 {{ failures.length }} 家
        <HelpTooltip :text="failures.map((row) => row.error || '财务同步失败').join('；')" />
      </span>
    </div>
  </section>
</template>
