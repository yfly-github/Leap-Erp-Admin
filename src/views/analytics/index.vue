<script setup lang="ts">
import { computed, ref } from 'vue'
import { RefreshCw } from 'lucide-vue-next'
import { useOrderStatistics } from '../../composables/useOrderStatistics'
import { useAccountBalances } from '../../composables/useAccountBalances'
import { useWorkspaceStore } from '../../stores/workspace'
import { useNotification, errorMessage } from '../../composables/useNotification'
import { useOrderViews } from '../../composables/useOrderViews'
import { useOrderFilterChips } from '../../composables/useOrderFilterChips'
import OrderFilterChips from '../../components/orders/OrderFilterChips.vue'
import { formatDate } from '../../utils/format'
import type { ReconciliationGroup } from '../../types/reconciliation'
import type { OrderWorkflowKey, OrderWorkflowSummary } from '../../types/orderWorkflow'
import OrderWorkflowPanel from './components/OrderWorkflowPanel.vue'
import OrderWorkflowDrawer from './components/OrderWorkflowDrawer.vue'
import type { PageQuery } from '../../types/wb'
import BalanceReconciliation from './components/BalanceReconciliation.vue'
import ReconciliationDrawer from './components/ReconciliationDrawer.vue'
import OrderFilters from '../../components/common/OrderFilters.vue'
import OrderSettlementFilters from '../../components/common/OrderSettlementFilters.vue'
import OrderViewSelect from '../../components/orders/OrderViewSelect.vue'
import HelpTooltip from '../../components/common/HelpTooltip.vue'
import ExpenseLedgerDrawer from '../../components/finance/ExpenseLedgerDrawer.vue'
import DailyOrderChart from './components/DailyOrderChart.vue'
import StatusDistribution from './components/StatusDistribution.vue'
import AccountBalancePanel from './components/AccountBalancePanel.vue'
import FinancialOverview from './components/FinancialOverview.vue'
import FinanceSyncStatus from './components/FinanceSyncStatus.vue'
import OrderKpis from './components/OrderKpis.vue'
import OrderAmounts from './components/OrderAmounts.vue'
import StoreComparison from './components/StoreComparison.vue'
import ExpenseSummary from './components/ExpenseSummary.vue'

const { filters, data, appliedQuery, loading, error, loadedAt, load } = useOrderStatistics()
const balances = useAccountBalances()
const { startDate, endDate, timeField, status, supplierStatus } = filters
const { settlementStatus, netFilter, netCurrency, netMinimum, netMaximum, netSort, rangeApplied } =
  filters.settlement
const { view, advancedCount } = useOrderViews(filters)
const { chips: filterChips, clearAll: clearFilterChips } = useOrderFilterChips(filters)
function resetAnalytics() {
  filters.reset()
  filters.selectPeriod(30)
}
const workspace = useWorkspaceStore()
const { notify } = useNotification()
const financeSubmitting = ref(false)
const showUnallocated = ref(false)
const reconciliationTarget = ref<ReconciliationGroup | null>(null)
const reconciliationQuery = computed<Partial<PageQuery>>(() => ({ ...appliedQuery.value }))
const activeReconciliationGroup = computed(() => {
  const target = reconciliationTarget.value
  return (
    data.value?.finance.reconciliation?.groups.find(
      (item) => item.store_id === target?.store_id && item.currency === target?.currency,
    ) || target
  )
})
function inspectReconciliation(group: ReconciliationGroup) {
  reconciliationTarget.value = group
}
async function refreshAccountMoney() {
  await balances.refresh()
  await load()
}
const workflowTarget = ref<{
  key: OrderWorkflowKey
  workflow: OrderWorkflowSummary
  query: Partial<PageQuery>
  shopName: string
} | null>(null)
const allWorkflowOrders = computed(
  () =>
    ![
      'date_from',
      'date_to',
      'status',
      'supplier_status',
      'settlement_status',
      'net_filter',
      'search',
    ].some((key) => appliedQuery.value[key as keyof PageQuery]),
)
function inspectWorkflow(key: OrderWorkflowKey) {
  if (loading.value || !data.value?.workflow) return
  workflowTarget.value = {
    key,
    workflow: data.value.workflow,
    query: { ...appliedQuery.value },
    shopName: workspace.selectedStore?.name || '全部店铺',
  }
}
const total = computed(() => data.value?.summary.total || 0)
const financeActive = computed(() =>
  data.value?.finance.sync.some((job) => ['queued', 'running'].includes(job.status)),
)
const filterCount = computed(() => filterChips.value.length)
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
</script>

<template>
  <div class="analytics-page">
    <section class="panel analytics-controls">
      <div class="dashboard-page-heading">
        <div>
          <h1>订单经营概览</h1>
          <span class="dashboard-shop">{{ workspace.selectedStore?.name || '全部店铺' }}</span>
        </div>
        <div class="dashboard-heading-actions">
          <button
            class="btn"
            :disabled="financeSubmitting || financeActive"
            @click="synchronizeFinance"
          >
            <RefreshCw
              :size="14"
              :class="{ spin: financeSubmitting || financeActive }"
            />
            {{ financeActive ? '财务同步中' : '同步财务' }}
          </button>
          <button
            class="btn"
            :disabled="loading"
            @click="load"
          >
            <RefreshCw
              :size="14"
              :class="{ spin: loading }"
            />
            更新统计
          </button>
        </div>
      </div>
      <OrderFilters
        v-model:time-field="timeField"
        v-model:start-date="startDate"
        v-model:end-date="endDate"
        v-model:status="status"
        v-model:supplier-status="supplierStatus"
        compact
        :filter-count="filterCount"
        :advanced-count="advancedCount"
        reset-title="恢复近 30 天及默认筛选"
        @reset="resetAnalytics"
      >
        <template #summary>
          <OrderFilterChips
            :chips="filterChips"
            @clear="clearFilterChips"
          />
        </template>
        <template #views><OrderViewSelect v-model="view" /></template>
        <OrderSettlementFilters
          section="primary"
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
        <template #advanced>
          <OrderSettlementFilters
            section="advanced"
            v-model:status="settlementStatus"
            v-model:amount="netFilter"
            v-model:currency="netCurrency"
            v-model:minimum="netMinimum"
            v-model:maximum="netMaximum"
            v-model:sort="netSort"
          />
        </template>
      </OrderFilters>
      <FinanceSyncStatus
        :jobs="data?.finance.sync || []"
        :accounts="balances.accounts.value"
      />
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
      class="dashboard-loading"
      role="status"
    >
      正在更新统计…
    </div>
    <h2 class="analytics-section-title">订单量</h2>
    <OrderKpis :summary="data?.summary" />
    <p
      v-if="data?.summary.unknown"
      class="analytics-note"
    >
      另有 {{ data.summary.unknown }} 笔状态未知，尚未归入状态分类。
    </p>
    <OrderWorkflowPanel
      v-if="data?.workflow"
      :data="data.workflow"
      :loading="loading"
      :all-time="allWorkflowOrders"
      @inspect="inspectWorkflow"
      @all="filters.reset"
    />
    <h2 class="analytics-section-title">资金与核算</h2>
    <div class="dashboard-money-grid">
      <AccountBalancePanel
        :accounts="balances.accounts.value"
        :loading="balances.loading.value"
        :error="balances.error.value"
        @refresh="refreshAccountMoney"
      />
      <FinancialOverview :finance="data?.finance" />
    </div>
    <BalanceReconciliation
      :data="data?.finance.reconciliation"
      :loading="loading"
      @inspect="inspectReconciliation"
      @all="filters.reset"
    />
    <h2 class="analytics-section-title">趋势与分布</h2>
    <div class="analytics-charts">
      <DailyOrderChart
        :data="data?.daily || []"
        :start="startDate"
        :end="endDate"
        :time-field="timeField"
        :available="Boolean(data) && !loading"
      />
      <StatusDistribution
        :data="data?.distribution || []"
        :total="total"
      />
    </div>
    <ExpenseSummary
      :expenses="data?.finance.expenses"
      @unallocated="showUnallocated = true"
    />
    <OrderAmounts
      :amounts="data?.amounts || []"
      :converted-amounts="data?.converted_amounts || []"
      :loading="loading"
    />
    <StoreComparison
      v-if="(data?.stores.length || 0) > 1"
      :stores="data!.stores"
    />
    <p class="dashboard-read-time">
      统计读取于 {{ formatDate(loadedAt) }}
      <HelpTooltip
        text="统计读取时间表示本页面从数据库读取数据的时间，不代表 WB 数据同步完成时间。账户余额与财务报表分别标注其更新时间。"
      />
    </p>
  </div>
  <OrderWorkflowDrawer
    v-if="workflowTarget"
    :workflow="workflowTarget.workflow"
    :initial-group="workflowTarget.key"
    :query="workflowTarget.query"
    :shop-name="workflowTarget.shopName"
    @close="workflowTarget = null"
  />
  <ReconciliationDrawer
    v-if="reconciliationTarget"
    :group="activeReconciliationGroup!"
    :query="reconciliationQuery"
    v-model:start="startDate"
    v-model:end="endDate"
    v-model:time-field="timeField"
    :scope-loading="loading"
    :scope-error="error"
    @refresh-scope="load"
    @close="reconciliationTarget = null"
  />
  <ExpenseLedgerDrawer
    v-if="showUnallocated"
    :query="expenseQuery"
    @close="showUnallocated = false"
  />
</template>
