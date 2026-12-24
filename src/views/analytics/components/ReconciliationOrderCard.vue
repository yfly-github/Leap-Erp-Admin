<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ChevronDown, ReceiptText } from 'lucide-vue-next'
import type { ReconciliationOrder } from '../../../types/reconciliation'
import { formatDate } from '../../../utils/format'
import { isZeroAmount } from '../../../utils/reconciliation'
import { settlementAmountTone } from '../../../utils/settlement'
import ReconciliationMoney from './ReconciliationMoney.vue'
import ReconciliationRecord from './ReconciliationRecord.vue'
import ReconciliationOrderType from './ReconciliationOrderType.vue'
import HelpTooltip from '../../../components/common/HelpTooltip.vue'

const props = defineProps<{ order: ReconciliationOrder }>()
const imageFailed = ref(false)
watch(
  () => props.order.product?.photo,
  () => {
    imageFailed.value = false
  },
)
const productTitle = computed(
  () => props.order.product?.title || props.order.article || '商品信息未同步',
)
const metrics = computed(() =>
  [
    { key: 'sales_amount', label: '销售回款', value: props.order.sales_amount, deduction: false },
    { key: 'refund_amount', label: '退款冲减', value: props.order.refund_amount, deduction: true },
    {
      key: 'logistics_amount',
      label: '物流',
      value: props.order.logistics_amount,
      deduction: true,
    },
    {
      key: 'penalty_amount',
      label:
        settlementAmountTone(props.order.penalty_amount) === 'negative' ? '罚款冲回' : '已记罚款',
      value: props.order.penalty_amount,
      deduction: true,
    },
    {
      key: 'other_fee_amount',
      label: '其他费用',
      value: props.order.other_fee_amount,
      deduction: true,
    },
  ].filter((item) => item.value !== null && !isZeroAmount(item.value)),
)
const penaltyNote = computed(() => {
  if (props.order.ambiguous || props.order.order_id === null) return ''
  const canceled =
    ['canceled', 'declined_by_client', 'canceled_by_client', 'canceled_by_carrier'].includes(
      props.order.wb_status || '',
    ) || ['cancel', 'cancel_carrier'].includes(props.order.supplier_status || '')
  if (!canceled) return ''
  if (props.order.penalty_amount === null) return '罚款明细待补齐'
  return isZeroAmount(props.order.penalty_amount) ? '暂未记罚款' : ''
})
const accountingRange = computed(() => {
  const start = props.order.accounting_from?.slice(0, 10)
  const end = props.order.accounting_to?.slice(0, 10)
  return start && end ? (start === end ? start : start + ' — ' + end) : '记账日未知'
})
const title = computed(() => {
  if (props.order.ambiguous) return '订单关联待核对'
  const id = props.order.order_id || props.order.wb_order_id
  return id ? '订单 ' + id : '未关联订单的流水'
})
</script>

<template>
  <details class="recon-order">
    <summary>
      <span class="recon-order-photo">
        <img
          v-if="order.product?.photo && !imageFailed"
          :src="order.product.photo"
          :alt="productTitle"
          loading="lazy"
          @error="imageFailed = true"
        />
        <ReceiptText
          v-else
          :size="22"
          aria-label="暂无商品图片"
        />
      </span>
      <span class="recon-order-heading">
        <strong
          class="recon-product-title"
          :title="productTitle"
        >
          {{ productTitle }}
        </strong>
        <span class="recon-order-number">
          <span>{{ title }} · {{ order.record_count }} 条收支明细</span>
          <ReconciliationOrderType :order="order" />
        </span>
        <span class="recon-order-dates">
          <span>下单 {{ order.ordered_at ? formatDate(order.ordered_at) : '时间未知' }}</span>
          <span>记账 {{ accountingRange }}</span>
        </span>
      </span>
      <span class="recon-order-value">
        <ReconciliationMoney
          :value="order.net_amount"
          :currency="order.currency"
        />
        <small>订单净额</small>
      </span>
      <ChevronDown
        class="recon-order-chevron"
        :size="15"
        aria-hidden="true"
      />
      <span
        v-if="metrics.length"
        class="recon-order-metrics"
      >
        <span
          v-for="metric in metrics"
          :key="metric.key"
        >
          {{ metric.label }}
          <ReconciliationMoney
            :value="metric.value"
            :currency="order.currency"
            :deduction="metric.deduction"
          />
        </span>
      </span>
      <span
        v-if="penaltyNote"
        class="recon-order-penalty-note"
        title="只反映当前已同步、已发布的财务明细；暂未记罚款不代表免罚，后续报表可能补记或冲回。物流费用与罚款分别核对。"
      >
        {{ penaltyNote }}
      </span>
      <span
        v-if="order.missing_fields || order.ambiguous"
        class="recon-order-warning"
      >
        {{
          order.missing_fields
            ? '金额字段待补全，暂不计算订单净额'
            : '关联存在歧义，保留独立流水待核对'
        }}
      </span>
    </summary>
    <div class="recon-order-content">
      <div
        v-if="order.article || order.ordered_at || order.wb_status || order.supplier_status"
        class="recon-order-context"
      >
        <span v-if="order.article">{{ order.article }}</span>
        <small v-if="order.ordered_at">下单 {{ formatDate(order.ordered_at) }}</small>
        <small
          v-if="order.wb_status || order.supplier_status"
          class="recon-order-status-source"
          title="来自WB订单API的当前状态，不等于记录了谁手动取消；自动关闭需结合取消原因和历史事件确认。"
        >
          WB状态码：
          <code>{{ order.wb_status || '未提供' }}</code>
          · 商家阶段码：
          <code>{{ order.supplier_status || '未提供' }}</code>
        </small>
      </div>
      <div class="recon-order-source-heading">
        <h4>
          收支明细
          <span>{{ order.record_count }} 条</span>
        </h4>
        <HelpTooltip
          text="每条明细对应一条原始财务记录，可能是销售、物流扣费或退款等，并非一笔新订单。跨报表和跨记账日期的收支完整保留，展开每条明细可核对凭证。订单净额未扣采购成本。"
        />
      </div>
      <div class="recon-order-records">
        <ReconciliationRecord
          v-for="record in order.records"
          :key="record.report_id + ':' + record.row_id"
          :row="record"
          nested
        />
      </div>
    </div>
  </details>
</template>

<style scoped>
.recon-order {
  border: 1px solid #e3eaf4;
  border-radius: 9px;
  background: #fff;
}
.recon-order > summary {
  display: grid;
  grid-template-columns: 48px minmax(0, 1fr) auto 15px;
  align-items: center;
  gap: 10px;
  padding: 15px 14px;
  border-radius: 9px;
  list-style: none;
  cursor: pointer;
  transition: background 150ms;
}
.recon-order > summary::-webkit-details-marker {
  display: none;
}
.recon-order > summary:hover {
  background: #fafcff;
}
.recon-order > summary:focus-visible {
  outline: 2px solid #b6c5ff;
  outline-offset: 2px;
}
.recon-order-photo {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 62px;
  overflow: hidden;
  border: 1px solid #edf0f5;
  color: #8b9db6;
  background: #eef3fc;
  border-radius: 8px;
}
.recon-order-photo img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  background: #fff;
}
.recon-order-heading {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 7px;
}
.recon-product-title {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.recon-order-heading .recon-order-number {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px 8px;
  color: #6d819e;
  font-size: 10px;
}
.recon-order-heading strong {
  color: #3f587b;
  font-size: 12px;
  font-weight: 600;
}
.recon-order-heading > span {
  color: #91a1b8;
  font-size: 10px;
  line-height: 1.5;
}
.recon-order-dates {
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.recon-order-value {
  display: flex;
  flex-direction: column;
  align-items: end;
  gap: 4px;
}
.recon-order-value .recon-money {
  font-size: 17px;
}
.recon-order-value small {
  color: #9aa8bb;
  font-size: 9px;
}
.recon-order-chevron {
  color: #98a9c1;
  transition: transform 150ms;
}
.recon-order-metrics {
  grid-column: 2 / -1;
  display: flex;
  flex-wrap: wrap;
  gap: 7px 16px;
  padding-top: 2px;
}
.recon-order-metrics > span {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px;
  color: #8b9bb2;
  font-size: 10px;
}
.recon-order-metrics :deep(.recon-money) {
  font-size: 11px;
  font-weight: 500;
}
.recon-order-penalty-note {
  grid-column: 2 / -1;
  color: #96a3b6;
  font-size: 10px;
  line-height: 1.5;
}
.recon-order-warning {
  grid-column: 2 / -1;
  color: #ab7c3a;
  font-size: 10px;
}
.recon-order[open] > summary {
  border-bottom: 1px solid #eaf0f7;
  border-radius: 9px 9px 0 0;
  background: #fbfcff;
}
.recon-order[open] > summary .recon-order-chevron {
  transform: rotate(180deg);
}
.recon-order-content {
  padding: 14px;
}
.recon-order-context {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 14px;
  color: #7d90aa;
  font-size: 11px;
  overflow-wrap: anywhere;
}
.recon-order-context small {
  font-size: 10px;
  color: #98a6bb;
}
.recon-order-source-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}
.recon-order-source-heading h4 {
  margin: 0;
  color: #7b8ea9;
  font-size: 11px;
  font-weight: 500;
}
.recon-order-source-heading h4 span {
  margin-left: 5px;
  padding: 2px 5px;
  border-radius: 4px;
  background: #f0f4fa;
  color: #93a2b9;
  font-size: 9px;
}
.recon-order-records {
  display: grid;
  gap: 8px;
}
@media (max-width: 480px) {
  .recon-order > summary {
    grid-template-columns: 36px minmax(0, 1fr) auto 13px;
    padding: 13px 11px;
    gap: 9px;
  }
  .recon-order-icon {
    display: none;
  }
  .recon-order-metrics,
  .recon-order-warning {
    grid-column: 2 / -1;
  }
  .recon-order-value .recon-money {
    font-size: 15px;
  }
  .recon-order-content {
    padding: 11px;
  }
}
</style>
