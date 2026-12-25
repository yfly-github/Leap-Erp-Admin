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
const feeSharePercent = computed(() => {
  if (!net.value || feeImpact.value === null) return null
  const payout = Number(net.value.payout_amount)
  const fee = Number(feeImpact.value)
  if (!Number.isFinite(payout) || !Number.isFinite(fee) || payout === 0) return null
  return Math.min(100, Math.max(0, (Math.abs(fee) / Math.abs(payout)) * 100))
})
const activeFees = computed(
  () => net.value?.fees?.filter((fee) => !/^[-+]?0+(?:\.0+)?$/.test(fee.amount)) || [],
)
const activeIncludedFees = computed(
  () =>
    net.value?.included_fees?.filter(
      (fee) => fee.amount !== null && !/^[-+]?0+(?:\.0+)?$/.test(fee.amount),
    ) || [],
)
const active = computed(() =>
  props.finance?.sync.some((row) => ['queued', 'running'].includes(row.status)),
)
const failures = computed(() => props.finance?.sync.filter((row) => row.status === 'failed') || [])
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
        <small
          v-if="summary"
          class="financial-coverage"
        >
          已核算 {{ summary.calculated_orders }} 笔
          <span v-if="summary.pending_orders">· 其余待财务明细</span>
        </small>
        <div
          v-if="feeSharePercent !== null"
          class="financial-fee-share"
        >
          <div
            class="financial-fee-share-track"
            aria-hidden="true"
          >
            <span :style="{ width: feeSharePercent + '%' }" />
          </div>
          <span>另扣费用占回款 {{ feeSharePercent.toFixed(1) }}%</span>
        </div>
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
      v-if="net"
      class="financial-breakdown"
    >
      <details class="financial-breakdown-details">
        <summary>查看费用组成</summary>
        <dl>
          <div>
            <dt>销售结算</dt>
            <dd>{{ formatDecimalAmount(net.sales_settlement, currency) }}</dd>
          </div>
          <div>
            <dt>退货结算</dt>
            <dd>
              {{ formatDecimalAmount(deductionImpact(net.return_settlement) || '0', currency) }}
            </dd>
          </div>
          <div
            v-for="fee in activeFees"
            :key="fee.field"
          >
            <dt>{{ fee.label }}</dt>
            <dd :class="settlementAmountTone(deductionImpact(fee.amount))">
              {{ formatDecimalAmount(deductionImpact(fee.amount) || '0', currency) }}
            </dd>
          </div>
          <div
            v-for="fee in activeIncludedFees"
            :key="fee.field"
          >
            <dt>{{ fee.label }}（已含或参考）</dt>
            <dd>{{ formatDecimalAmount(fee.amount!, currency) }}</dd>
          </div>
        </dl>
        <p v-if="!net.fees">逐项费用明细尚未更新。</p>
        <p v-else-if="!activeFees.length">当前没有另扣费用。</p>
      </details>
    </div>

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
.financial-overview {
  display: flex;
  flex-direction: column;
}
.financial-overview .dashboard-panel-heading {
  padding: 16px 20px;
}
.financial-net {
  flex: 1;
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
.financial-coverage {
  display: block;
  margin-top: 7px;
  color: #8e9d97;
  font-size: 10px;
}
.financial-fee-share {
  display: grid;
  gap: 6px;
  margin-top: 12px;
  max-width: 360px;
  color: #8e9d97;
  font-size: 10px;
  font-variant-numeric: tabular-nums;
}
.financial-fee-share-track {
  height: 5px;
  border-radius: 999px;
  background: #eef2f0;
  overflow: hidden;
}
.financial-fee-share-track span {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: #d98a5f;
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
.financial-breakdown {
  padding: 14px 20px 16px;
  border-top: 1px solid #edf1f0;
}
.financial-breakdown-details .negative {
  color: #c75e54;
}
.financial-breakdown-details .positive {
  color: #32977e;
}
.financial-breakdown-details .neutral {
  color: #7d9186;
}
.financial-breakdown-details {
  color: #6d8291;
  font-size: 11px;
}
.financial-breakdown-details summary {
  cursor: pointer;
  width: fit-content;
}
.financial-breakdown-details dl {
  margin: 10px 0 0;
  max-width: 560px;
}
.financial-breakdown-details dl > div {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 5px 0;
  border-bottom: 1px solid #f0f3f2;
}
.financial-breakdown-details dd {
  margin: 0;
  font-variant-numeric: tabular-nums;
  text-align: right;
}
.financial-breakdown-details p {
  margin: 8px 0 0;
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
  .financial-breakdown {
    padding: 14px 16px;
  }
  .financial-overview .dashboard-panel-heading {
    padding: 14px 16px;
  }
  .financial-net {
    padding: 16px;
  }
  .financial-status {
    padding: 9px 16px;
  }
}
</style>
