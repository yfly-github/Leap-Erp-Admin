<script setup lang="ts">
import type { OrderDetailSection } from '../../../types/orderDetail'
import OrderDetailNavigation from '../../../components/orders/OrderDetailNavigation.vue'
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { History, RefreshCw } from 'lucide-vue-next'
import { fetchOrderHistory } from '../../../api/wb'
import type { Order, OrderHistory } from '../../../types/wb'
import {
  statusDescriptions,
  statusLabels,
  supplierLabels,
  historyStatusLabel,
} from '../../../utils/labels'
import { formatDate } from '../../../utils/format'
import { useWorkspaceStore } from '../../../stores/workspace'
import { useNotification, errorMessage } from '../../../composables/useNotification'
import OrderStatusLabel from '../../../components/orders/OrderStatusLabel.vue'
import HelpTooltip from '../../../components/common/HelpTooltip.vue'
import DetailDrawer from '../../../components/common/DetailDrawer.vue'

const props = defineProps<{ order: Order }>()
defineEmits<{ close: []; navigate: [section: OrderDetailSection] }>()
const workspace = useWorkspaceStore()
const { notify } = useNotification()
const data = ref<OrderHistory | null>(null)
const loading = ref(false)
const error = ref('')
const source = ref<'platform' | 'observed'>('platform')
const controller = new AbortController()
const events = computed(() =>
  (data.value?.events || []).filter((event) => event.source === source.value),
)
const platformCount = computed(
  () => data.value?.events.filter((event) => event.source === 'platform').length || 0,
)
const localCount = computed(
  () => data.value?.events.filter((event) => event.source === 'observed').length || 0,
)

async function load() {
  loading.value = true
  error.value = ''
  try {
    data.value = await fetchOrderHistory(props.order.store_id, props.order.id, controller.signal)
    if (!platformCount.value) source.value = 'observed'
  } catch (cause) {
    if (!(cause instanceof DOMException && cause.name === 'AbortError'))
      error.value = errorMessage(cause)
  } finally {
    loading.value = false
  }
}

async function synchronize() {
  try {
    notify(await workspace.synchronize('orders', 'full', [props.order.store_id]))
  } catch (cause) {
    notify(errorMessage(cause))
  }
}

onMounted(load)
onUnmounted(() => controller.abort())
</script>

<template>
  <DetailDrawer
    title="订单状态记录"
    @close="$emit('close')"
  >
    <template #navigation>
      <OrderDetailNavigation
        section="history"
        @navigate="$emit('navigate', $event)"
      />
    </template>
    <div class="history-order-heading">
      <span class="pill">{{ workspace.storeName(order.store_id) }}</span>
      <h2>订单 {{ order.id }}</h2>
      <p class="muted">{{ order.product?.title || order.article }}</p>
    </div>
    <dl class="detail-grid">
      <dt>当前 WB 状态</dt>
      <dd><OrderStatusLabel :code="data?.current_wb_status" /></dd>
      <dt>当前商家状态</dt>
      <dd>
        {{
          supplierLabels[data?.current_supplier_status || ''] ||
          data?.current_supplier_status ||
          '—'
        }}
      </dd>
      <dt>下单时间</dt>
      <dd>{{ formatDate(order.createdAt) }}</dd>
      <dt>签收时间</dt>
      <dd>{{ data?.signed_at ? formatDate(data.signed_at) : '平台未返回准确时间' }}</dd>
    </dl>
    <div class="history-actions">
      <button
        class="btn"
        :disabled="loading"
        @click="load"
      >
        <RefreshCw :size="15" />
        刷新记录
      </button>
      <button
        class="btn primary"
        @click="synchronize"
      >
        <History :size="15" />
        同步最新状态
      </button>
    </div>
    <div class="segmented-control">
      <button
        :class="{ active: source === 'platform' }"
        @click="source = 'platform'"
      >
        WB 平台历史 {{ platformCount }}
      </button>
      <button
        :class="{ active: source === 'observed' }"
        @click="source = 'observed'"
      >
        本地观察记录 {{ localCount }}
      </button>
    </div>
    <p
      v-if="error"
      class="error-message"
      role="alert"
    >
      {{ error }}
    </p>
    <p
      v-if="loading"
      class="muted"
    >
      正在加载状态记录…
    </p>
    <ol
      v-else
      class="status-timeline"
    >
      <li
        v-for="event in events"
        :key="event.key"
      >
        <span class="timeline-dot" />
        <div>
          <strong :title="event.code || undefined">{{ historyStatusLabel(event.code) }}</strong>
          <HelpTooltip
            v-if="statusDescriptions[event.code || '']"
            :text="statusDescriptions[event.code || '']"
            label="历史状态说明"
          />
          <p v-if="event.source === 'observed'">
            {{ event.data.initial ? '首次同步观察到此状态' : '同步时观察到状态变化' }}
            <span v-if="event.data.supplier_status">
              · 商家：{{ supplierLabels[event.data.supplier_status] || event.data.supplier_status }}
            </span>
          </p>
          <p v-if="event.source === 'observed' && event.data.from_wb_status">
            上次 WB 状态：{{ statusLabels[event.data.from_wb_status] || event.data.from_wb_status }}
          </p>
          <time>
            {{
              event.occurred_at
                ? formatDate(event.occurred_at)
                : event.source === 'observed'
                  ? '观察时间 ' + formatDate(event.observed_at)
                  : '平台未提供发生时间'
            }}
          </time>
        </div>
      </li>
    </ol>
    <p
      v-if="!loading && !events.length"
      class="field-help"
    >
      暂无此来源的状态记录，可同步后刷新。
    </p>
    <p class="history-note">
      WB 历史适用于跨境 FBS
      订单，可能不包含所有节点或准确时间。本地记录从首次接入后开始积累，观察时间不等于状态实际发生时间。
    </p>
  </DetailDrawer>
</template>
