<script setup lang="ts">
import { computed } from 'vue'
import { ArrowDownLeft, ArrowUpRight, ChevronDown, FileText } from 'lucide-vue-next'
import type { ReconciliationRecord } from '../../../types/reconciliation'
import { formatDate } from '../../../utils/format'
import { financialReasonInfo } from '../../../utils/financialReason'
import { isZeroAmount } from '../../../utils/reconciliation'
import { settlementAmountTone } from '../../../utils/settlement'
import ReconciliationMoney from './ReconciliationMoney.vue'

const props = withDefaults(defineProps<{ row: ReconciliationRecord; nested?: boolean }>(), {
  nested: false,
})
const reasonInfo = computed(() => financialReasonInfo(props.row.reason))
const tone = computed(() => settlementAmountTone(props.row.net_amount))
const mainFees = computed(() =>
  props.row.items.filter(
    (item) => !item.reference && !item.included_in_payout && !isZeroAmount(item.amount),
  ),
)
const otherItems = computed(() => props.row.items.filter((item) => !mainFees.value.includes(item)))
const icon = computed(() =>
  tone.value === 'positive' ? ArrowDownLeft : tone.value === 'negative' ? ArrowUpRight : FileText,
)
</script>

<template>
  <details class="recon-record">
    <summary>
      <span :class="['recon-record-icon', tone]">
        <component
          :is="icon"
          :size="18"
        />
      </span>
      <span class="recon-record-heading">
        <span class="recon-record-title">
          <strong>{{ row.operation || row.document_type || '财务记账' }}</strong>
          <span v-if="!nested">订单 {{ row.order_id || row.wb_order_id || '未提供' }}</span>
        </span>
        <span class="recon-record-meta">
          记账 {{ row.accounting_date?.slice(0, 10) || '未知' }}
          <i v-if="!nested" />
          <span
            v-if="!nested"
            :class="{ unlinked: !row.order_id }"
          >
            {{ row.order_id ? '已关联订单' : '未关联本地订单' }}
          </span>
        </span>
      </span>
      <span class="recon-record-value">
        <ReconciliationMoney
          :value="row.net_amount"
          :currency="row.currency"
        />
        <small>本条净额</small>
      </span>
      <ChevronDown
        class="recon-record-chevron"
        :size="15"
      />
    </summary>
    <div class="recon-record-content">
      <div class="recon-record-cashflow">
        <div>
          <span>本条结算回款</span>
          <ReconciliationMoney
            :value="row.payout_amount"
            :currency="row.currency"
          />
        </div>
        <div>
          <span>本条另扣费用</span>
          <ReconciliationMoney
            :value="row.fee_amount"
            :currency="row.currency"
            deduction
          />
        </div>
      </div>
      <div
        v-if="(!nested && (row.article || row.ordered_at)) || row.reason"
        class="recon-record-context"
      >
        <p v-if="!nested && row.article">{{ row.article }}</p>
        <span v-if="!nested && row.ordered_at">下单 {{ formatDate(row.ordered_at) }}</span>
        <template v-if="reasonInfo">
          <p :title="reasonInfo.description">{{ reasonInfo.label }}</p>
          <span>WB原文：{{ row.reason }}</span>
        </template>
        <p v-else-if="row.reason">{{ row.reason }}</p>
      </div>
      <dl
        v-if="mainFees.length"
        class="recon-key-values recon-main-fees"
      >
        <template
          v-for="item in mainFees"
          :key="item.field"
        >
          <dt>{{ item.label }}</dt>
          <dd>
            <ReconciliationMoney
              :value="item.amount"
              :currency="row.currency"
              deduction
            />
          </dd>
        </template>
      </dl>
      <details
        v-if="otherItems.length"
        class="recon-other-items"
      >
        <summary>
          其他项目与参考项
          <span>{{ otherItems.length }}</span>
          <ChevronDown :size="13" />
        </summary>
        <dl class="recon-key-values">
          <template
            v-for="item in otherItems"
            :key="item.field"
          >
            <dt>
              {{ item.label }}
              <small v-if="item.reference">参考项</small>
              <small v-else-if="item.included_in_payout">已含在回款</small>
            </dt>
            <dd>
              <ReconciliationMoney
                :value="item.amount"
                :currency="row.currency"
                :deduction="!item.reference && !item.included_in_payout"
                :muted="item.reference || item.included_in_payout"
              />
            </dd>
          </template>
        </dl>
      </details>
      <div class="recon-record-source">
        <span>原始报表凭证</span>
        <dl class="recon-key-values">
          <dt>报表编号</dt>
          <dd>{{ row.report_id }}</dd>
          <dt>明细编号</dt>
          <dd>{{ row.row_id }}</dd>
          <template v-if="row.srid">
            <dt>关联号</dt>
            <dd>{{ row.srid }}</dd>
          </template>
        </dl>
      </div>
      <p
        v-if="row.missing_fields"
        class="recon-record-warning"
      >
        部分金额字段尚未提供，当前净额暂不可计算。
      </p>
    </div>
  </details>
</template>
