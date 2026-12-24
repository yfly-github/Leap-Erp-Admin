<script setup lang="ts">
import type { OrderDetailSection } from '../../types/orderDetail'
import OrderDetailNavigation from '../../components/orders/OrderDetailNavigation.vue'
import { ref, watch } from 'vue'
import { RefreshCw } from 'lucide-vue-next'
import type { Order } from '../../types/wb'
import type { OrderSettlement } from '../../types/settlement'
import { fetchOrderSettlement } from '../../api/finance'
import { useWorkspaceStore } from '../../stores/workspace'
import { useNotification, errorMessage } from '../../composables/useNotification'
import { formatDecimalAmount } from '../../utils/finance'
import { formatDate } from '../../utils/format'
import { settlementAmountTone, settlementStateLabels } from '../../utils/settlement'
import DetailDrawer from '../common/DetailDrawer.vue'

const props = defineProps<{ order: Order }>()
defineEmits<{ close: []; navigate: [section: OrderDetailSection] }>()
const workspace = useWorkspaceStore()
const { notify } = useNotification()
const data = ref<OrderSettlement | null>(null)
const loading = ref(false)
const error = ref('')
const refresh = ref(0)
const submitting = ref(false)

watch(
  [() => props.order.store_id, () => props.order.id, () => workspace.revision, refresh],
  async (_, __, onCleanup) => {
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    loading.value = true
    error.value = ''
    data.value = null
    try {
      const result = await fetchOrderSettlement(
        props.order.store_id,
        props.order.id,
        controller.signal,
      )
      if (!controller.signal.aborted) data.value = result
    } catch (cause) {
      if (!controller.signal.aborted) error.value = errorMessage(cause)
    } finally {
      if (!controller.signal.aborted) loading.value = false
    }
  },
  { immediate: true },
)

async function synchronize() {
  submitting.value = true
  try {
    notify(await workspace.synchronize('finance', 'full', [props.order.store_id]))
  } catch (cause) {
    notify(errorMessage(cause))
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <DetailDrawer
    title="订单扣费后金额"
    @close="$emit('close')"
  >
    <template #navigation>
      <OrderDetailNavigation
        section="settlement"
        @navigate="$emit('navigate', $event)"
      />
    </template>
    <div class="expense-drawer-heading">
      <div>
        <span class="pill">{{ workspace.storeName(order.store_id) }}</span>
        <h2>订单 {{ order.id }}</h2>
        <p class="muted">{{ order.product?.title || order.article }}</p>
      </div>
      <div class="expense-drawer-actions">
        <button
          type="button"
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
          type="button"
          class="btn primary"
          :disabled="submitting"
          @click="synchronize"
        >
          同步财务明细
        </button>
      </div>
    </div>
    <p class="settlement-formula">销售结算 − 退货结算 − 物流、罚款及其他扣费</p>
    <p
      v-if="loading"
      role="status"
      class="muted"
    >
      正在读取订单收支…
    </p>
    <p
      v-else-if="error"
      role="alert"
      class="error-message"
    >
      {{ error }}
    </p>
    <template v-else-if="data">
      <section
        v-for="row in data.currencies"
        :key="row.currency"
        class="settlement-currency"
      >
        <div class="settlement-total">
          <span>扣费后金额 · {{ row.currency }}</span>
          <strong :class="['settlement-value', settlementAmountTone(row.net_amount)]">
            {{
              row.net_amount != null ? formatDecimalAmount(row.net_amount, row.currency) : '待确认'
            }}
          </strong>
          <small>{{ settlementStateLabels[row.state] }} · 未扣采购成本</small>
        </div>
        <dl class="detail-grid">
          <dt>销售结算</dt>
          <dd>
            {{
              row.sales_settlement != null
                ? formatDecimalAmount(row.sales_settlement, row.currency)
                : '未完整提供'
            }}
          </dd>
          <dt>退货结算抵扣</dt>
          <dd>
            {{
              row.return_settlement != null
                ? formatDecimalAmount(row.return_settlement, row.currency)
                : '未完整提供'
            }}
          </dd>
          <dt>销售减退货</dt>
          <dd>
            {{
              row.payout_amount != null
                ? formatDecimalAmount(row.payout_amount, row.currency)
                : '待确认'
            }}
          </dd>
          <dt>另扣费用</dt>
          <dd>
            {{
              row.fee_amount != null
                ? formatDecimalAmount(row.fee_amount, row.currency)
                : '待补齐明细'
            }}
          </dd>
        </dl>
        <ul
          v-if="row.reasons.length"
          class="settlement-reasons"
        >
          <li
            v-for="reason in row.reasons"
            :key="reason"
          >
            {{ reason }}
          </li>
        </ul>
        <h3 class="detail-section-title">扣减费用分解</h3>
        <dl class="settlement-fees">
          <template
            v-for="fee in row.fees"
            :key="fee.field"
          >
            <dt :title="fee.field">{{ fee.label }}</dt>
            <dd>
              {{ fee.amount != null ? formatDecimalAmount(fee.amount, row.currency) : '未提供' }}
              <small v-if="fee.missing_rows">{{ fee.missing_rows }} 条明细未提供</small>
            </dd>
          </template>
        </dl>
        <p class="settlement-source">
          {{ row.rows }} 条匹配日报明细 · 最近记账 {{ row.last_report_date || '未提供日期' }}
          <br />
          同步于 {{ formatDate(row.synced_at) }}
        </p>
      </section>
      <p
        v-if="!data.currencies.length"
        class="settlement-empty"
      >
        暂无可精确匹配的财务日报。平台账单发布并完成同步后，自动计算扣费后金额。
      </p>
      <ul class="expense-notes">
        <li
          v-for="note in data.notes"
          :key="note"
        >
          {{ note }}
        </li>
        <li>负数费用代表冲销或补偿，计算时保留符号。不同币种分别计算。</li>
      </ul>
    </template>
  </DetailDrawer>
</template>
