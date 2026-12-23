<script setup lang="ts">
import { computed } from 'vue'
import { RefreshCw } from 'lucide-vue-next'
import type { OrderStatistics } from '../../../types/wb'
import { formatDate } from '../../../utils/format'
import { formatDecimalAmount } from '../../../utils/finance'

const props = defineProps<{ finance?: OrderStatistics['finance']; submitting: boolean }>()
defineEmits<{ synchronize: [] }>()
const active = computed(() =>
  props.finance?.sync.some((job) => ['queued', 'running'].includes(job.status)),
)
const failures = computed(() => props.finance?.sync.filter((job) => job.status === 'failed') || [])
const metrics = [
  { key: 'sales_amount', label: '销售金额', description: '报表销售明细', tone: 'blue' },
  { key: 'payout_amount', label: '回款金额', description: '商品结算口径', tone: 'green' },
  { key: 'refund_amount', label: '退款金额', description: '报表退货明细', tone: 'orange' },
] as const
</script>

<template>
  <section class="panel finance-panel">
    <div class="panel-heading">
      <div>
        <h2>销售、回款与退款</h2>
        <p>所选 FBS 订单的已发布财务日报 · 按币种分开汇总</p>
      </div>
      <button
        class="btn"
        :disabled="submitting || active"
        @click="$emit('synchronize')"
      >
        <RefreshCw
          :size="15"
          :class="{ spin: active || submitting }"
        />
        {{ active ? '财务同步中…' : '同步财务明细' }}
      </button>
    </div>
    <div
      v-if="active"
      class="loading-line"
    >
      正在分页读取财务明细，当前金额可能尚不完整。
    </div>
    <div
      v-for="job in failures"
      :key="job.store_id"
      class="error-banner"
    >
      店铺 {{ job.store_id }}：{{ job.error || '财务同步失败，请重试' }}
    </div>
    <template v-if="finance?.amounts.length">
      <div
        v-for="row in finance.amounts"
        :key="row.currency"
        class="finance-currency"
      >
        <div class="finance-currency-label">
          {{ row.currency }}
          <small>{{ row.rows }} 条匹配明细</small>
        </div>
        <div class="finance-metrics">
          <div
            v-for="metric in metrics"
            :key="metric.key"
            :class="['finance-metric', metric.tone]"
          >
            <span>{{ metric.label }}</span>
            <strong>{{ formatDecimalAmount(row[metric.key], row.currency) }}</strong>
            <small>{{ metric.description }}</small>
          </div>
        </div>
      </div>
    </template>
    <div
      v-else
      class="finance-metrics finance-empty"
    >
      <div
        v-for="metric in metrics"
        :key="metric.key"
        class="finance-metric"
      >
        <span>{{ metric.label }}</span>
        <strong>—</strong>
        <small>{{ finance?.sync.length ? '尚无可匹配的已发布明细' : '请先同步财务明细' }}</small>
      </div>
    </div>
    <div class="panel-footnote">
      回款为 forPay 销售减退货，未分摊店铺物流、仓储等费用，不等于银行实际到账。
    </div>
  </section>
</template>
