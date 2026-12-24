<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Calculator, RefreshCw } from 'lucide-vue-next'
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
    label: '报表结算回款',
    help: '当前筛选订单全部已匹配报表明细的 forPay 销售减退货，可能包含尚未纳入完整核算的记录。已含佣金和支付手续费，未减物流等另扣费用，不表示已提现；与上方仅已核算订单的回款范围可能不同。',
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
    <header class="dashboard-panel-heading">
      <div class="financial-heading-title">
        <h2>
          <Calculator :size="16" />
          所选订单核算
          <HelpTooltip
            text="跟随上方店铺、订单时间与状态筛选。仅核算精确匹配到订单的已发布明细，不等于全店账户余额。"
          />
        </h2>
        <span class="financial-cost-note">未扣采购成本</span>
      </div>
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
    </header>

    <div
      class="financial-net"
      :class="net ? settlementAmountTone(net.net_amount) : 'neutral'"
    >
      <div class="financial-result">
        <span class="financial-net-label">
          扣费后金额
          <HelpTooltip
            text="已核算订单的销售结算减退货结算，再减物流、罚款等另扣费用。未扣采购成本，未分摊无法归属订单的店铺费用。仅有费用的订单会计入负数，缺少明细的订单不按零计算。"
          />
        </span>
        <strong
          :class="['settlement-value', net ? settlementAmountTone(net.net_amount) : 'neutral']"
        >
          {{ net ? formatDecimalAmount(net.net_amount, currency) : '—' }}
        </strong>
      </div>
      <dl
        v-if="net"
        class="financial-equation"
        aria-label="核算金额构成"
      >
        <div>
          <dt>
            已核算回款
            <HelpTooltip
              text="仅统计已纳入上方扣费后金额核算的订单回款，即销售结算减退货结算。已含平台佣金和支付手续费，不重复扣除。"
            />
          </dt>
          <dd>{{ formatDecimalAmount(net.payout_amount, currency) }}</dd>
        </div>
        <div>
          <dt>
            另扣费用
            <HelpTooltip
              text="物流、罚款及其他尚未包含在回款中的费用，按对资金的影响显示。红色负值表示扣款，正值表示费用冲回；不重复扣佣金和支付手续费。"
            />
          </dt>
          <dd :class="['financial-fee-impact', settlementAmountTone(feeImpact)]">
            {{ feeImpact === null ? '—' : formatDecimalAmount(feeImpact, currency) }}
          </dd>
        </div>
      </dl>
      <span
        v-else
        class="financial-no-records"
      >
        等待可核算的财务明细
      </span>
    </div>

    <div
      class="financial-progress"
      aria-label="订单核算进度"
    >
      <span class="financial-calculated">
        <i />
        <span>已核算</span>
        <b>{{ summary?.calculated_orders ?? '—' }}</b>
        笔
      </span>
      <span class="financial-pending">
        <i />
        <span>待明细</span>
        <b>{{ summary?.pending_orders ?? '—' }}</b>
        笔
      </span>
      <span
        v-if="summary?.fees_only_orders"
        class="financial-fees-only"
      >
        含 {{ summary.fees_only_orders }} 笔仅记费用
        <HelpTooltip
          text="包含在已核算订单数内，不另外累加。这部分订单当前只有已发布费用；后续销售、退货或调整明细可能改变核算结果。"
        />
      </span>
    </div>

    <dl class="financial-metric-row">
      <div
        v-for="metric in metrics"
        :key="metric.key"
      >
        <dt>
          {{ metric.label }}
          <HelpTooltip :text="metric.help" />
        </dt>
        <dd>{{ report ? formatDecimalAmount(report[metric.key], currency) : '—' }}</dd>
      </div>
    </dl>
    <footer class="financial-status">
      <span
        v-if="active"
        class="financial-sync"
        role="status"
      >
        <RefreshCw
          :size="12"
          class="spin"
        />
        财务明细正在同步，核算金额暂不完整
      </span>
      <span v-else>{{ report ? report.rows + ' 条已匹配财务明细' : '尚无可匹配的财务明细' }}</span>
      <span
        v-if="failures.length"
        class="account-error"
      >
        同步失败 {{ failures.length }} 家
        <HelpTooltip :text="failures.map((row) => row.error || '财务同步失败').join('；')" />
      </span>
    </footer>
  </section>
</template>

<style scoped>
.financial-overview .dashboard-panel-heading {
  padding: 16px 20px;
}
.financial-heading-title,
.financial-heading-title h2 {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.financial-heading-title {
  gap: 6px 12px;
}
.financial-heading-title h2 > svg {
  color: #7a8fb3;
}
.financial-cost-note {
  padding: 3px 7px;
  border: 1px solid #edf0f5;
  border-radius: 4px;
  background: #f8fafd;
  color: #91a0b4;
  font-size: 9px;
}
.financial-net {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(200px, 0.8fr);
  align-items: center;
  gap: 20px;
  padding: 22px 20px;
  background: #fafcfb;
}
.financial-net.negative {
  background: #fffaf9;
}
.financial-net.neutral {
  background: #fafbfd;
}
.financial-result {
  min-width: 0;
}
.financial-net-label,
.financial-equation dt {
  display: inline-flex;
  align-items: center;
  color: #82938d;
  font-size: 11px;
}
.financial-result > strong {
  display: block;
  margin-top: 8px;
  font-size: clamp(26px, 2vw, 32px);
  font-weight: 650;
  letter-spacing: -0.6px;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}
.financial-equation {
  display: grid;
  gap: 13px;
  margin: 0;
  padding-left: 20px;
  border-left: 1px solid #e7eee9;
}
.financial-equation > div {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 4px 12px;
}
.financial-equation dt {
  color: #85968f;
  font-size: 10px;
}
.financial-equation dd {
  margin: 0;
  color: #536d61;
  font-size: 13px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}
.financial-equation .financial-fee-impact.negative {
  color: #c75e54;
}
.financial-equation .financial-fee-impact.positive {
  color: #32977e;
}
.financial-equation .financial-fee-impact.neutral {
  color: #8a9a93;
}
.financial-no-records {
  color: #a0acba;
  font-size: 11px;
}
.financial-progress {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 20px;
  padding: 11px 20px;
  border-bottom: 1px solid #edf1f6;
  color: #8b9ab0;
  font-size: 10px;
}
.financial-progress > span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.financial-progress i {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #51a48e;
}
.financial-pending i {
  background: #d9a262;
}
.financial-progress b {
  color: #526c8d;
  font-size: 12px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.financial-progress .financial-fees-only {
  margin-left: auto;
  color: #97a4b7;
}
.financial-metric-row {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
  margin: 0;
  padding: 16px 20px;
}
.financial-metric-row > div + div {
  padding-left: 16px;
  border-left: 1px solid #edf1f6;
}
.financial-metric-row dt {
  display: flex;
  align-items: center;
  color: #8c9aaf;
  font-size: 10px;
}
.financial-metric-row dd {
  margin: 7px 0 0;
  color: #4b6588;
  font-size: 16px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  overflow-wrap: anywhere;
}
.financial-status {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 6px 16px;
  padding: 9px 20px;
  border-top: 1px solid #edf1f6;
  background: #fcfdff;
  color: #9aa7b9;
  font-size: 10px;
}
.financial-status > span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.financial-status .financial-sync {
  color: #a58452;
}
@media (max-width: 1250px) and (min-width: 1051px), (max-width: 580px) {
  .financial-net {
    grid-template-columns: minmax(0, 1fr);
    gap: 16px;
    padding: 18px 20px;
  }
  .financial-equation {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
    border-left: 0;
    padding: 0;
  }
  .financial-equation > div {
    display: grid;
    gap: 4px;
  }
}
@media (max-width: 440px) {
  .financial-overview .dashboard-panel-heading {
    padding: 14px 16px;
  }
  .financial-net {
    padding: 16px;
  }
  .financial-progress {
    padding: 10px 16px;
    gap: 6px 14px;
  }
  .financial-progress .financial-fees-only {
    flex-basis: 100%;
    margin-left: 0;
  }
  .financial-metric-row {
    grid-template-columns: 1fr;
    gap: 10px;
    padding: 14px 16px;
  }
  .financial-metric-row > div {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
  }
  .financial-metric-row > div + div {
    padding: 0;
    border-left: 0;
  }
  .financial-metric-row dd {
    margin: 0;
  }
  .financial-status {
    padding: 9px 16px;
  }
}
</style>
