<script setup lang="ts">
import { ref } from 'vue'
import { Package, RefreshCw, Search } from 'lucide-vue-next'
import { fetchOrders } from '../../api/wb'
import { usePagedList } from '../../composables/usePagedList'
import { useOrderFilters } from '../../composables/useOrderFilters'
import { useWorkspaceStore } from '../../stores/workspace'
import { useNotification, errorMessage } from '../../composables/useNotification'
import { formatDate, formatMoney } from '../../utils/format'
import { statusLabels, supplierLabels } from '../../utils/labels'
import type { Order } from '../../types/wb'
import EmptyState from '../../components/common/EmptyState.vue'
import Pagination from '../../components/common/Pagination.vue'
import OrderFilters from '../../components/common/OrderFilters.vue'
import OrderDetailDrawer from './components/OrderDetailDrawer.vue'
import PriceValue from './components/PriceValue.vue'
import OrderHistoryDrawer from './components/OrderHistoryDrawer.vue'
import OrderExpenseCell from './components/OrderExpenseCell.vue'
import ExpenseLedgerDrawer from '../../components/finance/ExpenseLedgerDrawer.vue'

const workspace = useWorkspaceStore()
const filters = useOrderFilters()
const { startDate, endDate, timeField, status, supplierStatus } = filters
const { items, total, page, search, loading, error, load } = usePagedList(
  fetchOrders,
  filters.query,
)
const { notify } = useNotification()
const detail = ref<Order | null>(null)
const historyOrder = ref<Order | null>(null)
const expenseOrder = ref<Order | null>(null)
const syncBusy = ref(false)

function showHistory(order: Order | null) {
  historyOrder.value = order
  detail.value = null
}

function showExpenses(order: Order | null) {
  expenseOrder.value = order
  detail.value = null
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
  <section class="panel">
    <div class="panel-heading">
      <div>
        <h2>
          FBS 订单
          <span class="count-pill">{{ total.toLocaleString() }}</span>
        </h2>
        <p>商品图片与库存按同店铺关联；订单金额、历史报表价、商品现价分别展示</p>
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
        同步订单与价格库存
      </button>
    </div>
    <div class="toolbar">
      <label class="search-input">
        <Search :size="17" />
        <input
          v-model="search"
          aria-label="搜索订单"
          placeholder="搜索订单编号或商家编码"
        />
      </label>
      <button
        class="icon-button"
        aria-label="刷新订单"
        :disabled="loading"
        @click="load"
      >
        <RefreshCw
          :size="16"
          :class="{ spin: loading }"
        />
      </button>
    </div>
    <OrderFilters
      v-model:time-field="timeField"
      v-model:start-date="startDate"
      v-model:end-date="endDate"
      v-model:status="status"
      v-model:supplier-status="supplierStatus"
      @period="filters.selectPeriod"
    />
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
      正在读取订单…
    </div>
    <div
      v-if="items.length"
      class="table-scroll orders-table"
    >
      <table>
        <thead>
          <tr>
            <th>订单 / 商品</th>
            <th>店铺 / 订单时间</th>
            <th>订单原币金额</th>
            <th>当前零售价</th>
            <th>商家现价 / 折扣</th>
            <th>WB 成交价 / 折扣</th>
            <th>税费 / 物流 / 其他费用</th>
            <th>发货仓库存</th>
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
                    @click="detail = order"
                  >
                    {{ order.product?.title || order.article }}
                  </button>
                  <small class="number">{{ order.id }}</small>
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
            <td class="number">{{ formatMoney(order) }}</td>
            <td>
              <PriceValue
                :value="order.commerce?.listing?.retail_price"
                :currency="order.commerce?.listing?.currency"
              />
              <small class="cell-sub">当前商品价格</small>
            </td>
            <td>
              <PriceValue
                :value="order.commerce?.listing?.seller_price"
                :currency="order.commerce?.listing?.currency"
              />
              <small class="cell-sub">
                商家折扣
                {{
                  order.commerce?.listing?.seller_discount != null
                    ? order.commerce.listing.seller_discount + '%'
                    : '—'
                }}
              </small>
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
            <td>
              <OrderExpenseCell
                :currencies="order.expenses || []"
                @open="showExpenses(order)"
              />
            </td>
            <td>
              <span :class="['stock-count', { empty: order.commerce?.stock === 0 }]">
                {{ order.commerce?.stock ?? '—' }}
              </span>
              <small class="cell-sub">仓 {{ order.warehouseId }}</small>
            </td>
            <td>
              <span :class="['badge', order.wbStatus === 'sold' ? 'success' : 'neutral']">
                {{ statusLabels[order.wbStatus || ''] || order.wbStatus || '状态未返回' }}
              </span>
              <small class="cell-sub">
                {{ supplierLabels[order.supplierStatus || ''] || order.supplierStatus || '—' }}
              </small>
            </td>
            <td class="right">
              <div class="order-row-actions">
                <button
                  class="text-button"
                  @click="detail = order"
                >
                  查看详情
                </button>
                <button
                  class="text-button"
                  @click="historyOrder = order"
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
      description="可调整店铺、时间或状态条件，或先同步订单。"
    />
    <Pagination
      v-model:page="page"
      :total="total"
    />
  </section>
  <OrderDetailDrawer
    v-if="detail"
    :order="detail"
    @history="showHistory(detail)"
    @expenses="showExpenses(detail)"
    @close="detail = null"
  />
  <OrderHistoryDrawer
    v-if="historyOrder"
    :order="historyOrder"
    @close="historyOrder = null"
  />
  <ExpenseLedgerDrawer
    v-if="expenseOrder"
    :key="`${expenseOrder.store_id}:${expenseOrder.id}`"
    :order="expenseOrder"
    @close="expenseOrder = null"
  />
</template>
