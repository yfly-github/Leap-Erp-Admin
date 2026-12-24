<script setup lang="ts">
import { computed } from 'vue'
import { ShoppingBag, Truck, CheckCircle2, XCircle } from 'lucide-vue-next'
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
    help: '统计已同步的 FBS 组装任务，每个任务算一笔。默认近三个月；不等于 WB 后台开店以来全部订单。',
  },
  {
    label: '履约中',
    value: props.summary?.pending,
    icon: Truck,
    tone: 'orange',
    caption: '尚未签收或取消',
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
    label: '已取消 / 退回',
    value: props.summary?.canceled,
    icon: XCircle,
    tone: 'neutral',
    caption: rate(props.summary?.canceled),
    help: '汇总卖家/系统取消、买家取消、平台标记买家拒收和瑕疵退回。具体原因可在订单列表和状态记录查看。',
  },
])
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
