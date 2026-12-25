<script setup lang="ts">
import { computed } from 'vue'
import { ShoppingBag, Truck, CheckCircle2, XCircle, CornerDownLeft } from 'lucide-vue-next'
import HelpTooltip from '../../../components/common/HelpTooltip.vue'
import type { OrderStatistics } from '../../../types/wb'

const props = defineProps<{ summary?: OrderStatistics['summary'] }>()
const cards = computed(() => [
  {
    label: '筛选订单',
    value: props.summary?.total,
    icon: ShoppingBag,
    tone: 'blue',
    caption: '当前店铺与筛选范围',
    help: '统计已同步的 FBS 组装任务，每个任务算一笔，遵循当前店铺和日期范围；首页默认近 30 天。',
  },
  {
    label: '履约中',
    value: props.summary?.pending,
    icon: Truck,
    tone: 'orange',
    caption: '新增、备货与配送',
    help: '包括新增、配货、头程配送、分拣、待自提。不是仅统计 WB 后台的配送中标签。',
  },
  {
    label: '已签收',
    value: props.summary?.sold,
    icon: CheckCircle2,
    tone: 'green',
    caption: rate(props.summary?.sold),
    help: '当前 WB 状态为 sold；按所选日期类型归集订单，不等同于财务结算完成。',
  },
  {
    label: '已取消',
    value: props.summary?.canceled,
    icon: XCircle,
    tone: 'neutral',
    caption: cancellationCaption(props.summary),
    help: '按发起方拆分：卖家取消只认商家阶段 supplierStatus=cancel；买家取消只认 declined_by_client（买家初期取消）；承运商取消认 canceled_by_carrier 或 cancel_carrier；仅有 wbStatus=canceled 且无明确标记的记为发起方待核对，不直接认定为卖家操作。买家拒收和瑕疵处理单独统计在拒收/退回。罚款金额按已发布财务明细核对，不根据取消类型推算。',
  },
  {
    label: '拒收 / 退回',
    value: props.summary?.returned,
    icon: CornerDownLeft,
    tone: 'violet',
    caption: rate(props.summary?.returned),
    help: '按当前 WB 状态 canceled_by_client（收货时取消/拒收标记）和 defect（瑕疵处理）统计，不代表已确认退回仓库或已完成退款。签收后的财务退款仍以已发布报表核对。',
  },
])
function cancellationCaption(summary?: OrderStatistics['summary']) {
  if (!summary) return '等待统计'
  if (
    summary.seller_canceled == null &&
    summary.buyer_canceled == null &&
    summary.carrier_canceled == null &&
    summary.canceled_unknown == null
  )
    return rate(summary.canceled)
  return `卖家 ${summary.seller_canceled ?? 0} · 买家 ${summary.buyer_canceled ?? 0} · 承运商 ${summary.carrier_canceled ?? 0} · 待核对 ${summary.canceled_unknown ?? 0}`
}
function rate(value?: number) {
  return props.summary
    ? '占订单 ' +
        (props.summary.total ? (((value || 0) / props.summary.total) * 100).toFixed(1) : '0.0') +
        '%'
    : '等待统计'
}
</script>

<template>
  <div class="analytics-kpis">
    <article
      v-for="card in cards"
      :key="card.label"
      class="panel dashboard-kpi"
    >
      <span :class="['dashboard-kpi-icon', card.tone]">
        <component
          :is="card.icon"
          :size="20"
        />
      </span>
      <div>
        <span class="dashboard-kpi-label">
          {{ card.label }}
          <HelpTooltip :text="card.help" />
        </span>
        <strong>
          {{ card.value == null ? '—' : card.value.toLocaleString() }}
          <small>笔</small>
        </strong>
        <span class="dashboard-kpi-caption">{{ card.caption }}</span>
      </div>
    </article>
  </div>
</template>
