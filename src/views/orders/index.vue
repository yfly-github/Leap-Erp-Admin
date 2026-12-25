<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useOrderInspector } from '../../composables/useOrderInspector'
import { Download, Package, RefreshCw, Search } from 'lucide-vue-next'
import { fetchOrders } from '../../api/wb'
import { usePagedList } from '../../composables/usePagedList'
import { useOrderFilters } from '../../composables/useOrderFilters'
import { useWorkspaceStore } from '../../stores/workspace'
import { useNotification, errorMessage } from '../../composables/useNotification'
import { formatDate } from '../../utils/format'
import { orderQueryLabel } from '../../utils/orderQueryLabel'
import { supplierLabels } from '../../utils/labels'
import EmptyState from '../../components/common/EmptyState.vue'
import Pagination from '../../components/common/Pagination.vue'
import OrderFilters from '../../components/common/OrderFilters.vue'
import OrderSettlementFilters from '../../components/common/OrderSettlementFilters.vue'
import OrderDetailDrawer from './components/OrderDetailDrawer.vue'
import PriceValue from './components/PriceValue.vue'
import OrderCurrentPriceCell from './components/OrderCurrentPriceCell.vue'
import OrderHistoryDrawer from './components/OrderHistoryDrawer.vue'
import OrderExpenseCell from './components/OrderExpenseCell.vue'
import ExpenseLedgerDrawer from '../../components/finance/ExpenseLedgerDrawer.vue'
import OrderNetAmountCell from './components/OrderNetAmountCell.vue'
import OrderSettlementSummaryBar from './components/OrderSettlementSummaryBar.vue'
import OrderPageSummary from './components/OrderPageSummary.vue'
import OrderSettlementDrawer from '../../components/finance/OrderSettlementDrawer.vue'
import { useOrderViews } from '../../composables/useOrderViews'
import { useOrderAuditDownload } from '../../composables/useOrderAuditDownload'
import OrderStatusLabel from '../../components/orders/OrderStatusLabel.vue'
import OrderViewSelect from '../../components/orders/OrderViewSelect.vue'
import OrderSyncStatus from './components/OrderSyncStatus.vue'
import OrderCashflowCell from './components/OrderCashflowCell.vue'

const workspace = useWorkspaceStore()
const filters = useOrderFilters('3months')
const { startDate, endDate, timeField, status, supplierStatus } = filters
const { settlementStatus, netFilter, netCurrency, netMinimum, netMaximum, netSort, rangeApplied } =
  filters.settlement
const { items, meta, total, page, pageSize, search, loading, error, loadedAt, appliedQuery, load } =
  usePagedList(fetchOrders, filters.query)
const { notify } = useNotification()
const { current, open: openOrder, navigate, close: closeOrder } = useOrderInspector()
const syncBusy = ref(false)
const { view, advancedCount } = useOrderViews(filters)
const tableView = ref<'fulfillment' | 'finance'>(
  localStorage.getItem('leap-order-table-view') === 'fulfillment' ? 'fulfillment' : 'finance',
)
watch(tableView, (value) => localStorage.setItem('leap-order-table-view', value))
const exportQuery = computed(() => ({
  ...filters.query.value,
  search: search.value,
  store_id: workspace.selectedStoreId ? Number(workspace.selectedStoreId) : undefined,
}))
const {
  busy: exporting,
  progress: exportProgress,
  exportOrders,
} = useOrderAuditDownload(exportQuery)

function resetFilters() {
  search.value = ''
  filters.reset()
  page.value = 1
}

async function synchronize() {
  syncBusy.value = true
  try {
    notify(await workspace.synchronize('orders', 'full'))
  } catch (cause) {
    notify(errorMessage(cause))
  } finally {
    syncBusy.value = false
  }
}
</script>

<template>
  <section class="panel orders-panel">
    <div class="panel-heading">
      <div>
        <h2>
          FBS 订单
          <span class="count-pill">{{ total.toLocaleString() }}</span>
        </h2>
        <p>按店铺管理订单，查看成交、扣费与最新状态</p>
      </div>
      <button
        class="btn primary"
        :disabled="syncBusy"
        @click="synchronize"
      >
        <RefreshCw
          :size="16"
          :class="{ spin: syncBusy }"
        />
        同步订单与费用
      </button>
    </div>
    <OrderSyncStatus />
    <OrderFilters
      v-model:time-field="timeField"
      v-model:start-date="startDate"
      v-model:end-date="endDate"
      v-model:status="status"
      v-model:supplier-status="supplierStatus"
      :advanced-count="advancedCount"
      @reset="resetFilters"
    >
      <template #search>
        <label class="search-input order-search">
          <Search :size="16" />
          <input
            v-model="search"
            aria-label="搜索订单"
            placeholder="订单编号 / 商家编码"
          />
        </label>
      </template>
      <template #actions>
        <button
          type="button"
          class="icon-button"
          aria-label="刷新订单"
          title="重新查询当前筛选条件"
          :disabled="loading"
          @click="load"
        >
          <RefreshCw
            :size="16"
            :class="{ spin: loading }"
          />
        </button>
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
        :counts="loading ? undefined : meta?.settlement_counts"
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
      正在查询：{{ orderQueryLabel(filters.query.value) }}…
    </div>
    <p
      v-if="!loading && !error && appliedQuery && loadedAt"
      class="order-query-status"
      role="status"
    >
      已应用：{{ orderQueryLabel(appliedQuery) }}
      <span>读取于 {{ formatDate(loadedAt) }}</span>
    </p>
    <OrderSettlementSummaryBar
      v-if="!loading && !error && meta"
      :total="total"
      :summary="meta.net_settlement"
    />
    <div class="order-list-toolbar">
      <div
        class="order-table-view"
        role="group"
        aria-label="订单列表展示方式"
      >
        <button
          type="button"
          :class="{ active: tableView === 'finance' }"
          :aria-pressed="tableView === 'finance'"
          @click="tableView = 'finance'"
        >
          财务视图
        </button>
        <button
          type="button"
          :class="{ active: tableView === 'fulfillment' }"
          :aria-pressed="tableView === 'fulfillment'"
          @click="tableView = 'fulfillment'"
        >
          履约视图
        </button>
      </div>
      <span class="order-view-caption">
        {{
          tableView === 'finance'
            ? '核对回款、退款与平台扣费'
            : '跟进订单状态、签收时间与发货仓库存'
        }}
      </span>
      <button
        class="btn order-export-button"
        type="button"
        :disabled="exporting || loading || !!error || !total"
        title="下载当前筛选的全部订单、逐条费用和销售退货事件；ZIP内的CSV可用Excel打开"
        @click="exportOrders"
      >
        <Download :size="14" />
        {{ exporting ? '正在导出 ' + exportProgress : '下载订单核对包' }}
      </button>
    </div>
    <div
      v-if="items.length"
      :class="[
        'table-scroll',
        'orders-table',
        'orders-table-' + tableView,
        { 'is-loading': loading },
      ]"
      :aria-busy="loading"
    >
      <table>
        <thead>
          <tr>
            <th>订单 / 商品</th>
            <th>店铺 / 订单时间</th>
            <th v-if="tableView === 'fulfillment'">当前商品价格</th>
            <th>WB 成交价 / 折扣</th>
            <th v-if="tableView === 'finance'">销售回款 / 退款</th>
            <th v-if="tableView === 'finance'">
              扣费后金额
              <small class="cell-sub">未扣采购成本</small>
            </th>
            <th v-if="tableView === 'finance'">物流与其他费用</th>
            <th v-if="tableView === 'fulfillment'">发货仓库存</th>
            <th>订单状态</th>
            <th class="right">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="order in items"
            :key="`${order.store_id}:${order.id}`"
          >
            <td>
              <div class="product-cell">
                <img
                  v-if="order.product?.photo"
                  :src="order.product.photo"
                  alt=""
                  loading="lazy"
                  referrerpolicy="no-referrer"
                />
                <span
                  v-else
                  class="photo-placeholder"
                >
                  <Package :size="22" />
                </span>
                <div>
                  <button
                    class="product-title"
                    @click="openOrder(order)"
                  >
                    {{ order.product?.title || order.article }}
                  </button>
                  <small class="number">订单 {{ order.id }}</small>
                  <small class="muted article">{{ order.article }}</small>
                </div>
              </div>
            </td>
            <td>
              <span class="store-chip">{{ workspace.storeName(order.store_id) }}</span>
              <small class="cell-sub">下单 {{ formatDate(order.createdAt) }}</small>
              <small class="cell-sub">
                签收
                {{
                  order.signed_at
                    ? formatDate(order.signed_at)
                    : order.wbStatus === 'sold'
                      ? '平台未返回时间'
                      : '尚未签收'
                }}
              </small>
            </td>
            <td v-if="tableView === 'fulfillment'">
              <OrderCurrentPriceCell :listing="order.commerce?.listing" />
            </td>
            <td>
              <PriceValue
                :value="order.commerce?.order_report?.wb_price"
                :currency="order.commerce?.order_report?.currency"
                report
              />
              <small class="cell-sub">
                WB 折扣
                {{
                  order.commerce?.order_report?.wb_discount != null
                    ? order.commerce.order_report.wb_discount + '%'
                    : '—'
                }}
              </small>
            </td>
            <td v-if="tableView === 'finance'">
              <OrderCashflowCell :settlement="order.settlement" />
            </td>
            <td v-if="tableView === 'finance'">
              <OrderNetAmountCell
                :settlement="order.settlement"
                @open="openOrder(order, 'settlement')"
              />
            </td>
            <td v-if="tableView === 'finance'">
              <OrderExpenseCell
                :currencies="order.expenses || []"
                @open="openOrder(order, 'expenses')"
              />
            </td>
            <td v-if="tableView === 'fulfillment'">
              <span :class="['stock-count', { empty: order.commerce?.stock === 0 }]">
                {{ order.commerce?.stock ?? '—' }}
              </span>
              <small class="cell-sub">仓 {{ order.warehouseId }}</small>
            </td>
            <td>
              <OrderStatusLabel
                :code="order.wbStatus"
                badge
                fallback="状态未返回"
              />
              <small class="cell-sub">
                {{ supplierLabels[order.supplierStatus || ''] || order.supplierStatus || '—' }}
              </small>
            </td>
            <td class="right">
              <div class="order-row-actions">
                <button
                  class="text-button"
                  @click="openOrder(order)"
                >
                  查看详情
                </button>
                <button
                  class="text-button"
                  @click="openOrder(order, 'history')"
                >
                  状态记录
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <EmptyState
      v-else-if="!loading && !error"
      title="没有匹配的订单"
      description="可调整店铺、时间、结算进度或金额条件，也可点击重置。"
    />
    <OrderPageSummary
      v-if="!loading && !error && items.length && meta?.page_settlement"
      :count="items.length"
      :summary="meta.page_settlement"
    />
    <Pagination
      v-model:page="page"
      v-model:size="pageSize"
      :total="total"
      adjustable
    />
  </section>

  <OrderDetailDrawer
    v-if="current?.section === 'overview'"
    :order="current.order"
    @navigate="navigate"
    @history="navigate('history')"
    @expenses="navigate('expenses')"
    @settlement="navigate('settlement')"
    @close="closeOrder"
  />
  <OrderHistoryDrawer
    v-else-if="current?.section === 'history'"
    :key="`history:${current.order.store_id}:${current.order.id}`"
    :order="current.order"
    @navigate="navigate"
    @close="closeOrder"
  />
  <ExpenseLedgerDrawer
    v-else-if="current?.section === 'expenses'"
    :key="`expenses:${current.order.store_id}:${current.order.id}`"
    :order="current.order"
    @navigate="navigate"
    @close="closeOrder"
  />
  <OrderSettlementDrawer
    v-else-if="current?.section === 'settlement'"
    :key="`settlement:${current.order.store_id}:${current.order.id}`"
    :order="current.order"
    @navigate="navigate"
    @close="closeOrder"
  />
</template>
