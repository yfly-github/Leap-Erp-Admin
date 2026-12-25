<script setup lang="ts">
import { computed } from 'vue'
import { Download, RefreshCw, FileSearch } from 'lucide-vue-next'
import DetailDrawer from '../../../components/common/DetailDrawer.vue'
import Pagination from '../../../components/common/Pagination.vue'
import HelpTooltip from '../../../components/common/HelpTooltip.vue'
import ProductThumbnail from '../../../components/orders/ProductThumbnail.vue'
import { useWorkflowOrders } from '../../../composables/useWorkflowOrders'
import {
  workflowStates,
  workflowStatusLabel,
  workflowSupplierLabel,
} from '../../../utils/orderWorkflow'
import { orderQueryLabel } from '../../../utils/orderQueryLabel'
import { formatDate } from '../../../utils/format'
import type { PageQuery } from '../../../types/wb'
import type { OrderWorkflowKey, OrderWorkflowSummary } from '../../../types/orderWorkflow'

const props = defineProps<{
  workflow: OrderWorkflowSummary
  query: Partial<PageQuery>
  initialGroup: OrderWorkflowKey
  shopName: string
}>()
defineEmits<{ close: [] }>()
const { group, status, page, size, data, loading, error, exporter, retry } = useWorkflowOrders(
  { ...props.query },
  props.initialGroup,
)
const currentGroup = computed(() => props.workflow.groups.find((item) => item.key === group.value)!)
const states = computed(() => workflowStates(currentGroup.value))
const expected = computed(() =>
  status.value
    ? states.value.find((state) => state.status === status.value)?.count || 0
    : currentGroup.value.count,
)
const changed = computed(() => data.value && data.value.total !== expected.value)
</script>
<template>
  <DetailDrawer
    title="订单状态对照明细"
    panel-class="workflow-drawer"
    @close="$emit('close')"
  >
    <div class="workflow-scope">
      <span>{{ shopName }}</span>
      <strong>{{ orderQueryLabel(query) }}</strong>
      <HelpTooltip :text="workflow.note" />
    </div>
    <p class="workflow-inference">
      API 状态推导，不是 WB 页签原值。完成页对照不等同于已签收或已结算。
    </p>
    <div class="workflow-selectors">
      <label>
        <span>对照分组</span>
        <select
          v-model="group"
          aria-label="状态对照分组"
        >
          <option
            v-for="item in workflow.groups"
            :key="item.key"
            :value="item.key"
          >
            {{ item.label }}（{{ item.count }}）
          </option>
        </select>
      </label>
      <label>
        <span>WB状态拆分</span>
        <select
          v-model="status"
          aria-label="分组内WB状态"
        >
          <option value="">全部状态（{{ currentGroup.count }}）</option>
          <option
            v-for="item in states.filter((state) => state.status)"
            :key="item.status!"
            :value="item.status!"
          >
            {{ workflowStatusLabel(item.status, group === 'delivering' ? 'complete' : null) }}（{{
              item.count
            }}）
          </option>
        </select>
      </label>
    </div>
    <div
      class="workflow-breakdown"
      aria-label="分组状态构成"
    >
      <button
        v-for="item in states"
        :key="item.status || 'missing'"
        type="button"
        :disabled="!item.status"
        :aria-pressed="status === item.status"
        :title="item.suppliers.join('；')"
        @click="status = status === item.status ? '' : item.status || ''"
      >
        {{ workflowStatusLabel(item.status, group === 'delivering' ? 'complete' : null) }}
        <strong>{{ item.count }}</strong>
      </button>
      <span v-if="!states.length">该分组暂无订单</span>
    </div>
    <div class="workflow-list-toolbar">
      <h3>
        对应订单
        <span>{{ data?.total ?? '—' }} 笔</span>
        <HelpTooltip :text="currentGroup.rule" />
      </h3>
      <button
        class="btn"
        :disabled="loading || Boolean(changed) || exporter.busy.value || !data?.total"
        @click="exporter.exportOrders"
      >
        <Download :size="14" />
        {{ exporter.busy.value ? exporter.progress.value : '导出核对清单' }}
      </button>
    </div>
    <p
      v-if="changed"
      role="alert"
      class="workflow-warning"
    >
      订单状态已变化，当前清单与打开时的数量快照不同。请关闭后更新统计，再核对或导出。
    </p>
    <div
      v-if="loading"
      class="workflow-message"
      role="status"
    >
      <RefreshCw
        :size="20"
        class="spin"
      />
      正在读取订单…
    </div>
    <div
      v-else-if="error"
      class="workflow-message error"
      role="alert"
    >
      {{ error }}
      <button
        class="btn"
        @click="retry"
      >
        重新读取
      </button>
    </div>
    <div
      v-else-if="!data?.items.length"
      class="workflow-message"
    >
      <FileSearch :size="24" />
      当前分组暂无对应订单
    </div>
    <div
      v-else
      class="workflow-order-list"
    >
      <article
        v-for="order in data.items"
        :key="order.store_id + ':' + order.id"
        class="workflow-order"
      >
        <ProductThumbnail
          :src="order.product?.photo"
          :title="order.product?.title"
        />
        <div class="workflow-order-info">
          <strong :title="order.product?.title || order.article">
            {{ order.product?.title || order.article || '商品信息未同步' }}
          </strong>
          <span class="workflow-order-id">订单 {{ order.id }}</span>
          <span>{{ order.article }}</span>
          <small>
            下单 {{ formatDate(order.createdAt) }} · 签收
            {{ order.signed_at ? formatDate(order.signed_at) : '尚未签收' }}
          </small>
        </div>
        <div class="workflow-order-status">
          <span>{{ workflowStatusLabel(order.wbStatus, order.supplierStatus) }}</span>
          <code>{{ order.wbStatus || '未提供' }}</code>
          <small>
            {{ workflowSupplierLabel(order.supplierStatus) }} ·
            {{ order.supplierStatus || '未提供' }}
          </small>
        </div>
      </article>
    </div>
    <Pagination
      v-if="data && !loading"
      v-model:page="page"
      v-model:size="size"
      :total="data.total"
      unit="笔订单"
      size-unit="单"
      adjustable
    />
    <p class="workflow-snapshot">
      按打开时的筛选条件查询 · 订单快照最早更新 {{ formatDate(workflow.oldest_snapshot_at) }}
    </p>
  </DetailDrawer>
</template>
<style scoped>
.workflow-scope {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 12px;
  color: #7a8da7;
  font-size: 11px;
}
.workflow-scope strong {
  font-weight: 500;
  color: #526d90;
}
.workflow-inference {
  margin: 10px 0 16px;
  color: #9a8660;
  font-size: 11px;
  line-height: 1.7;
}
.workflow-selectors {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
.workflow-selectors label {
  display: flex;
  flex-direction: column;
  gap: 7px;
  color: #8191aa;
  font-size: 11px;
}
.workflow-selectors select {
  width: 100%;
  min-width: 0;
  height: 36px;
  font-size: 12px;
  padding: 0 28px 0 9px;
}
.workflow-breakdown {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  margin: 13px 0 18px;
  color: #8b9bb2;
  font-size: 11px;
}
.workflow-breakdown button {
  display: inline-flex;
  gap: 7px;
  align-items: baseline;
  padding: 6px 9px;
  border: 1px solid #e8edf5;
  border-radius: 5px;
  background: #fbfcfe;
  color: #7388a4;
  font: inherit;
  cursor: pointer;
}
.workflow-breakdown button[aria-pressed='true'] {
  background: #edf2ff;
  border-color: #c9d6ff;
  color: #4866d0;
}
.workflow-breakdown button:focus-visible {
  outline: 2px solid #b6c5ff;
  outline-offset: 2px;
}
.workflow-list-toolbar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  padding: 13px 0;
  border-top: 1px solid #edf1f6;
}
.workflow-list-toolbar h3 {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  color: #3b5477;
  font-size: 13px;
  font-weight: 600;
}
.workflow-list-toolbar h3 > span {
  color: #8698b1;
  font-size: 11px;
  font-weight: 400;
}
.workflow-list-toolbar .btn {
  font-size: 11px;
  padding: 7px 10px;
}
.workflow-order-list {
  display: grid;
  gap: 9px;
}
.workflow-order {
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  padding: 13px 12px;
  border: 1px solid #e7edf6;
  border-radius: 7px;
}
.workflow-order-info,
.workflow-order-status {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 5px;
}
.workflow-order-info strong {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  color: #435e81;
  font-size: 12px;
  font-weight: 600;
}
.workflow-order-info > span {
  overflow-wrap: anywhere;
  color: #8e9fb6;
  font-size: 10px;
}
.workflow-order-info .workflow-order-id {
  color: #5c7496;
  font-size: 11px;
  user-select: all;
}
.workflow-order-info small {
  color: #98a5b8;
  font-size: 10px;
  line-height: 1.5;
}
.workflow-order-status {
  align-items: end;
  color: #637c9e;
  font-size: 11px;
}
.workflow-order-status code {
  max-width: 160px;
  overflow-wrap: anywhere;
  color: #9ba8ba;
  font-size: 9px;
  text-align: right;
}
.workflow-order-status small {
  color: #98a6bb;
  font-size: 9px;
}
.workflow-message {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  min-height: 180px;
  color: #98a6b9;
  font-size: 12px;
}
.workflow-message.error,
.workflow-warning {
  color: #ad725b;
  font-size: 11px;
  line-height: 1.7;
}
.workflow-snapshot {
  margin: 14px 0 0;
  color: #9aa7ba;
  font-size: 10px;
  line-height: 1.6;
}
@media (max-width: 520px) {
  .workflow-selectors {
    grid-template-columns: 1fr;
  }
  .workflow-order {
    grid-template-columns: 44px minmax(0, 1fr);
  }
  .workflow-order-status {
    grid-column: 2;
    align-items: start;
    flex-direction: row;
    flex-wrap: wrap;
    gap: 5px 8px;
  }
}
</style>
<style>
.workflow-drawer {
  width: min(780px, 100%);
}
.workflow-drawer .drawer-body {
  padding: 20px 24px;
}
</style>
