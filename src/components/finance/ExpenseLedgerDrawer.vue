<script setup lang="ts">
import type { OrderDetailSection } from '../../types/orderDetail'
import OrderDetailNavigation from '../../components/orders/OrderDetailNavigation.vue'
import { ref, watch } from 'vue'
import { RefreshCw } from 'lucide-vue-next'
import type { Order } from '../../types/wb'
import type { ExpenseLedger, ExpenseQuery } from '../../types/finance'
import { fetchOrderExpenses, fetchUnallocatedExpenses } from '../../api/finance'
import { useWorkspaceStore } from '../../stores/workspace'
import { errorMessage, useNotification } from '../../composables/useNotification'
import { formatDecimalAmount } from '../../utils/finance'
import DetailDrawer from '../common/DetailDrawer.vue'
import Pagination from '../common/Pagination.vue'
import ExpenseBreakdown from './ExpenseBreakdown.vue'

const props = defineProps<{ order?: Order; query?: ExpenseQuery }>()
defineEmits<{ close: []; navigate: [section: OrderDetailSection] }>()
const workspace = useWorkspaceStore()
const data = ref<ExpenseLedger | null>(null)
const page = ref(1)
const refresh = ref(0)
const loading = ref(false)
const error = ref('')
const submitting = ref(false)
const { notify } = useNotification()

async function synchronizeFinance() {
  submitting.value = true
  try {
    const storeId = props.order?.store_id ?? props.query?.store_id
    notify(await workspace.synchronize('finance', 'full', storeId ? [storeId] : undefined))
  } catch (cause) {
    notify(errorMessage(cause))
  } finally {
    submitting.value = false
  }
}

watch(
  [() => props.order, () => props.query],
  () => {
    page.value = 1
  },
  { deep: true },
)

watch(
  [() => props.order, () => props.query, page, refresh, () => workspace.revision],
  async (_, __, onCleanup) => {
    const controller = new AbortController()
    let cancelled = false
    onCleanup(() => {
      cancelled = true
      controller.abort()
    })
    loading.value = true
    error.value = ''
    data.value = null
    try {
      const result = props.order
        ? await fetchOrderExpenses(
            props.order.store_id,
            props.order.id,
            page.value,
            controller.signal,
          )
        : await fetchUnallocatedExpenses(props.query || {}, page.value, controller.signal)
      if (!cancelled) data.value = result
    } catch (cause) {
      if (!cancelled) error.value = errorMessage(cause)
    } finally {
      if (!cancelled) loading.value = false
    }
  },
  { immediate: true, deep: true },
)
</script>

<template>
  <DetailDrawer
    :title="order ? '订单费用明细' : '未归属订单的费用明细'"
    @close="$emit('close')"
  >
    <template
      v-if="order"
      #navigation
    >
      <OrderDetailNavigation
        section="expenses"
        @navigate="$emit('navigate', $event)"
      />
    </template>
    <div class="expense-drawer-heading">
      <div v-if="order">
        <span class="pill">{{ workspace.storeName(order.store_id) }}</span>
        <h2>订单 {{ order.id }}</h2>
        <p class="muted">{{ order.product?.title || order.article }}</p>
      </div>
      <div v-else>
        <h2>未归属订单 · 含店铺级费用</h2>
        <p class="field-help">按所选店铺和财务记账日期筛选，不套用订单状态，不分摊到具体订单。</p>
      </div>
      <div class="expense-drawer-actions">
        <button
          class="btn"
          :disabled="loading"
          @click="refresh++"
        >
          <RefreshCw
            :size="15"
            :class="{ spin: loading }"
          />
          刷新
        </button>
        <button
          class="btn primary"
          :disabled="submitting"
          @click="synchronizeFinance"
        >
          同步财务明细
        </button>
      </div>
    </div>
    <p
      v-if="loading"
      role="status"
      class="field-help"
    >
      正在读取财务费用…
    </p>
    <p
      v-else-if="error"
      role="alert"
      class="error-message"
    >
      {{ error }}
    </p>
    <template v-else-if="data">
      <ExpenseBreakdown :currencies="data.currencies" />
      <ul class="expense-notes">
        <li
          v-for="note in data.notes"
          :key="note"
        >
          {{ note }}
        </li>
        <li>小计仅包含已返回字段；未提供的数据不计入小计，不代表实际费用为零。</li>
      </ul>
      <h3 class="detail-section-title">原始报表记录 · {{ data.total }} 条</h3>
      <details
        v-for="row in data.items"
        :key="`${row.store_id}:${row.report_id}:${row.row_id}`"
        class="expense-ledger-row"
      >
        <summary>
          <strong>{{ row.operation || row.document_type || '财务记账' }}</strong>
          <span>
            {{ row.accounting_date?.slice(0, 10) || '未提供记账日期' }} · {{ row.currency }}
          </span>
          <small>{{ row.reason || '未提供费用原因' }}</small>
        </summary>
        <div class="expense-source">
          <span>{{ workspace.storeName(row.store_id) }}</span>
          <span>报表 {{ row.report_id }}</span>
          <span>明细 {{ row.row_id }}</span>
        </div>
        <dl class="expense-ledger-items">
          <template
            v-for="item in row.items"
            :key="item.field"
          >
            <dt :title="item.field">{{ item.label }}</dt>
            <dd>
              {{ formatDecimalAmount(item.amount!, row.currency) }}
              <small v-if="item.reference">参考项</small>
            </dd>
          </template>
        </dl>
        <p
          v-if="!row.items.length"
          class="field-help"
        >
          此记录未返回费用金额字段。
        </p>
      </details>
      <Pagination
        v-model:page="page"
        :total="data.total"
        :size="20"
      />
    </template>
  </DetailDrawer>
</template>
