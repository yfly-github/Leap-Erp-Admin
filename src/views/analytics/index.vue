<script setup lang="ts">
import { computed, ref } from 'vue'
import { CheckCircle2, Clock3, RefreshCw, ShoppingBag, XCircle } from 'lucide-vue-next'
import { useOrderStatistics } from '../../composables/useOrderStatistics'
import { formatMoney } from '../../utils/format'
import type { Order } from '../../types/wb'
import OrderFilters from '../../components/common/OrderFilters.vue'
import OrderSettlementFilters from '../../components/common/OrderSettlementFilters.vue'
import DailyOrderChart from './components/DailyOrderChart.vue'
import StatusDistribution from './components/StatusDistribution.vue'
import FinanceSummary from './components/FinanceSummary.vue'
import NetSettlementSummary from './components/NetSettlementSummary.vue'
import ExpenseSummary from './components/ExpenseSummary.vue'
import ExpenseLedgerDrawer from '../../components/finance/ExpenseLedgerDrawer.vue'
import { useWorkspaceStore } from '../../stores/workspace'
import { useNotification, errorMessage } from '../../composables/useNotification'

const { filters, data, loading, error, load } = useOrderStatistics()
const { startDate, endDate, timeField, status, supplierStatus } = filters
const { settlementStatus, netFilter, netCurrency, netMinimum, netMaximum, netSort, rangeApplied } =
  filters.settlement
const workspace = useWorkspaceStore()
const { notify } = useNotification()
const financeSubmitting = ref(false)
const showUnallocated = ref(false)
const expenseQuery = computed(() => ({
  store_id: workspace.selectedStoreId ? Number(workspace.selectedStoreId) : undefined,
  date_from: filters.query.value.date_from,
  date_to: filters.query.value.date_to,
  timezone_offset: -new Date().getTimezoneOffset(),
}))

async function synchronizeFinance() {
  financeSubmitting.value = true
  try {
    notify(await workspace.synchronize('finance', 'full'))
    await load()
  } catch (cause) {
    notify(errorMessage(cause))
  } finally {
    financeSubmitting.value = false
  }
}

const total = computed(() => data.value?.summary.total || 0)
const cards = computed(() => {
  const summary = data.value?.summary
  return [
    {
      label: '订单总量',
      value: summary?.total || 0,
      caption: '每笔 FBS 组装任务计一笔',
      icon: ShoppingBag,
      color: 'blue',
    },
    {
      label: '待处理 / 配送中',
      value: summary?.pending || 0,
      caption: '尚未签收或取消的已知状态',
      icon: Clock3,
      color: 'orange',
    },
    {
      label: '已签收',
      value: summary?.sold || 0,
      caption: `占比 ${total.value ? (((summary?.sold || 0) / total.value) * 100).toFixed(1) : '0.0'}%`,
      icon: CheckCircle2,
      color: 'green',
    },
    {
      label: '已取消 / 瑕疵取消',
      value: summary?.canceled || 0,
      caption: `占比 ${total.value ? (((summary?.canceled || 0) / total.value) * 100).toFixed(1) : '0.0'}%`,
      icon: XCircle,
      color: 'purple',
    },
  ]
})

function amount(value: number, code: number | null) {
  return formatMoney({ price: value, currencyCode: code || 0 } as Order)
}
</script>

<template>
  <div class="analytics-page">
    <section class="panel analytics-controls">
      <div class="panel-heading">
        <div>
          <h2>订单经营统计</h2>
          <p>按顶部店铺与下方条件联动分析 · {{ total.toLocaleString() }} 笔订单</p>
        </div>
        <button
          class="btn"
          :disabled="loading"
          @click="load"
        >
          <RefreshCw
            :size="16"
            :class="{ spin: loading }"
          />
          更新统计
        </button>
      </div>
      <OrderFilters
        v-model:time-field="timeField"
        v-model:start-date="startDate"
        v-model:end-date="endDate"
        v-model:status="status"
        v-model:supplier-status="supplierStatus"
        @reset="filters.reset"
      >
        <OrderSettlementFilters
          v-model:status="settlementStatus"
          v-model:amount="netFilter"
          v-model:currency="netCurrency"
          v-model:minimum="netMinimum"
          v-model:maximum="netMaximum"
          v-model:sort="netSort"
          :range-applied="rangeApplied"
          :counts="loading ? undefined : data?.settlement_counts"
          @apply="filters.settlement.applyRange"
        />
      </OrderFilters>
    </section>
    <div
      v-if="error"
      class="error-banner"
      role="alert"
    >
      {{ error }}
    </div>
    <div
      v-if="loading"
      class="loading-line"
      role="status"
    >
      正在汇总 MySQL 订单数据…
    </div>
    <div class="stat-grid analytics-kpis">
      <div
        v-for="card in cards"
        :key="card.label"
        class="stat-card"
      >
        <span :class="['stat-icon', card.color]"><component :is="card.icon" /></span>
        <div>
          <p>{{ card.label }}</p>
          <strong>
            {{ card.value.toLocaleString() }}
            <small>笔</small>
          </strong>
          <span class="stat-caption">{{ card.caption }}</span>
        </div>
      </div>
    </div>
    <div
      v-if="data?.summary.unknown"
      class="analytics-note"
    >
      另有 {{ data.summary.unknown }} 笔订单状态未返回，未计入待处理、签收或取消分类。
    </div>
    <section
      v-if="data?.amounts.length"
      class="panel amount-panel"
    >
      <div class="panel-heading">
        <div>
          <h2>订单金额 · 按币种分别汇总</h2>
          <p>使用 FBS 订单原币金额；签收金额为已签收订单的原币金额合计，不代表财务结算收入</p>
        </div>
      </div>
      <div class="currency-grid">
        <div
          v-for="row in data.amounts"
          :key="row.currency_code || 'unknown'"
          class="currency-card"
        >
          <span class="muted">订单金额 · 币种 {{ row.currency_code || '未知' }}</span>
          <strong>{{ amount(row.amount_minor, row.currency_code) }}</strong>
          <p>
            签收金额
            <b>{{ amount(row.sold_amount_minor, row.currency_code) }}</b>
          </p>
          <small>{{ row.count }} 笔订单 · {{ row.priced_count }} 笔包含金额</small>
        </div>
      </div>
    </section>
    <FinanceSummary
      :finance="data?.finance"
      :submitting="financeSubmitting"
      @synchronize="synchronizeFinance"
    />
    <NetSettlementSummary :summary="data?.finance.net_settlement" />
    <ExpenseSummary
      :expenses="data?.finance.expenses"
      @unallocated="showUnallocated = true"
    />
    <div class="analytics-charts">
      <DailyOrderChart
        :data="data?.daily || []"
        :start="startDate"
        :end="endDate"
      />
      <StatusDistribution
        :data="data?.distribution || []"
        :total="total"
      />
    </div>
    <section class="panel">
      <div class="panel-heading">
        <div>
          <h2>店铺对比</h2>
          <p>仅统计筛选范围内的订单，按订单量排序</p>
        </div>
      </div>
      <div class="table-scroll">
        <table>
          <thead>
            <tr>
              <th>店铺</th>
              <th>订单量</th>
              <th>已签收</th>
              <th>已取消</th>
              <th>签收占比</th>
              <th>取消占比</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="store in data?.stores || []"
              :key="store.store_id"
            >
              <td>
                <strong>{{ store.name }}</strong>
              </td>
              <td>{{ store.count.toLocaleString() }}</td>
              <td>{{ store.sold }}</td>
              <td>{{ store.canceled }}</td>
              <td>{{ store.count ? ((store.sold / store.count) * 100).toFixed(1) : '0.0' }}%</td>
              <td>
                {{ store.count ? ((store.canceled / store.count) * 100).toFixed(1) : '0.0' }}%
              </td>
            </tr>
            <tr v-if="!data?.stores.length">
              <td
                colspan="6"
                class="muted"
              >
                此筛选范围暂无店铺订单数据
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
    <p class="analytics-note">
      统计基于已同步的 FBS 订单快照。WB
      报表价格可能延迟更新；不同币种不相加，也不以商品现价回算历史订单金额。
    </p>
  </div>
  <ExpenseLedgerDrawer
    v-if="showUnallocated"
    :query="expenseQuery"
    @close="showUnallocated = false"
  />
</template>
