<script setup lang="ts">
import type { OrderDetailSection } from '../../../types/orderDetail'
import OrderDetailNavigation from '../../../components/orders/OrderDetailNavigation.vue'
import type { Order } from '../../../types/wb'
import { useWorkspaceStore } from '../../../stores/workspace'
import { formatDate, formatMoney } from '../../../utils/format'
import { supplierLabels } from '../../../utils/labels'
import OrderStatusLabel from '../../../components/orders/OrderStatusLabel.vue'
import DetailDrawer from '../../../components/common/DetailDrawer.vue'
import PriceValue from './PriceValue.vue'

defineProps<{ order: Order }>()
defineEmits<{
  close: []
  navigate: [section: OrderDetailSection]
  history: []
  expenses: []
  settlement: []
}>()
const workspace = useWorkspaceStore()
</script>

<template>
  <DetailDrawer
    title="订单详情"
    @close="$emit('close')"
  >
    <template #navigation>
      <OrderDetailNavigation
        section="overview"
        @navigate="$emit('navigate', $event)"
      />
    </template>
    <div class="order-detail-product">
      <img
        v-if="order.product?.photo"
        :src="order.product.photo"
        alt="对应商品图片"
        referrerpolicy="no-referrer"
      />
      <div>
        <span class="pill">{{ workspace.storeName(order.store_id) }}</span>
        <h2>{{ order.product?.title || order.article }}</h2>
        <p class="muted">订单 {{ order.id }} · WB {{ order.nmId }}</p>
      </div>
    </div>
    <dl class="detail-grid">
      <dt>商家编码</dt>
      <dd>{{ order.article }}</dd>
      <dt>订单原币金额</dt>
      <dd>{{ formatMoney(order) }}</dd>
      <dt>签收时间</dt>
      <dd>{{ order.signed_at ? formatDate(order.signed_at) : '平台未返回准确时间' }}</dd>
      <dt>下单时间</dt>
      <dd>{{ formatDate(order.createdAt) }}</dd>
      <dt>WB 状态</dt>
      <dd><OrderStatusLabel :code="order.wbStatus" /></dd>
      <dt>商家状态</dt>
      <dd>{{ supplierLabels[order.supplierStatus || ''] || order.supplierStatus || '—' }}</dd>
      <dt>物流单号</dt>
      <dd>{{ order.trackNumber || '—' }}</dd>
      <dt>仓库编号</dt>
      <dd>{{ order.warehouseId || '—' }}</dd>
      <dt>条码</dt>
      <dd>{{ order.skus?.join(' / ') || '—' }}</dd>
    </dl>
    <button
      class="btn"
      @click="$emit('history')"
    >
      查看完整状态记录
    </button>
    <button
      class="btn expense-detail-button"
      @click="$emit('expenses')"
    >
      查看税费、物流与其他费用
    </button>
    <button
      class="btn settlement-detail-button"
      @click="$emit('settlement')"
    >
      查看扣费后金额
    </button>
    <h3 class="detail-section-title">下单时价格 · WB 统计报表</h3>
    <dl class="detail-grid">
      <dt>零售价</dt>
      <dd>
        <PriceValue
          :value="order.commerce?.order_report?.retail_price"
          :currency="order.commerce?.order_report?.currency"
          report
        />
      </dd>
      <dt>商家折后价</dt>
      <dd>
        <PriceValue
          :value="order.commerce?.order_report?.seller_price"
          :currency="order.commerce?.order_report?.currency"
          report
        />
      </dd>
      <dt>WB 成交价</dt>
      <dd>
        <PriceValue
          :value="order.commerce?.order_report?.wb_price"
          :currency="order.commerce?.order_report?.currency"
          report
        />
      </dd>
      <dt>商家折扣</dt>
      <dd>
        {{
          order.commerce?.order_report?.seller_discount != null
            ? order.commerce.order_report.seller_discount + '%'
            : '—'
        }}
      </dd>
      <dt>WB 折扣（SPP）</dt>
      <dd>
        {{
          order.commerce?.order_report?.wb_discount != null
            ? order.commerce.order_report.wb_discount + '%'
            : '—'
        }}
      </dd>
    </dl>
    <p
      v-if="!order.commerce?.order_report"
      class="field-help"
    >
      未获得可按订单标识精确匹配的统计记录。此处不使用当前商品价格代替。
    </p>
    <h3 class="detail-section-title">当前商品价格与发货仓库存</h3>
    <dl class="detail-grid">
      <dt>当前零售价</dt>
      <dd>
        <PriceValue
          :value="order.commerce?.listing?.retail_price"
          :currency="order.commerce?.listing?.currency"
        />
      </dd>
      <dt>商家现价</dt>
      <dd>
        <PriceValue
          :value="order.commerce?.listing?.seller_price"
          :currency="order.commerce?.listing?.currency"
        />
      </dd>
      <dt>当前商家折扣</dt>
      <dd>
        {{
          order.commerce?.listing?.seller_discount != null
            ? order.commerce.listing.seller_discount + '%'
            : '—'
        }}
      </dd>
      <dt>WB Club 折扣</dt>
      <dd>
        {{
          order.commerce?.listing?.club_discount != null
            ? order.commerce.listing.club_discount + '%'
            : '—'
        }}
      </dd>
      <dt>当前发货仓库存</dt>
      <dd>{{ order.commerce?.stock != null ? order.commerce.stock + ' 件' : '未获取' }}</dd>
      <dt>采集时间</dt>
      <dd>{{ formatDate(order.commerce?.fetched_at) }}</dd>
    </dl>
    <p class="field-help">
      库存为对应规格在此订单发货仓的可售数量。Club 折扣与 WB 平台折扣分别展示。
    </p>
    <ul
      v-if="order.commerce?.notes.length"
      class="source-notes"
    >
      <li
        v-for="note in order.commerce.notes"
        :key="note"
      >
        {{ note }}
      </li>
    </ul>
  </DetailDrawer>
</template>
