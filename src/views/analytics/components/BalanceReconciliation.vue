<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ArrowRight, ListChecks } from 'lucide-vue-next'
import HelpTooltip from '../../../components/common/HelpTooltip.vue'
import { formatDecimalAmount } from '../../../utils/finance'
import { formatDate } from '../../../utils/format'
import { isZeroAmount, signedReconciliationAmount } from '../../../utils/reconciliation'
import type { Reconciliation, ReconciliationGroup } from '../../../types/reconciliation'

const props = defineProps<{ data?: Reconciliation; loading: boolean }>()
defineEmits<{ inspect: [group: ReconciliationGroup]; all: [] }>()
const selected = ref('')
const groups = computed(() => props.data?.groups || [])
function key(row: ReconciliationGroup) {
  return row.store_id + ':' + row.currency
}
watch(
  groups,
  (rows) => {
    if (!rows.some((row) => key(row) === selected.value)) {
      const preferred = rows.find((row) => row.currency === 'CNY') || rows[0]
      selected.value = preferred ? key(preferred) : ''
    }
  },
  { immediate: true },
)
const group = computed(() => groups.value.find((row) => key(row) === selected.value))
const pendingEvidence = computed(() => group.value?.verification?.state === 'evidence_pending')
const stateLabel = computed(() => {
  if (['queued', 'running'].includes(group.value?.sync_status || '')) return '财务核对中'
  if (pendingEvidence.value) return '差额待官方凭证'
  if (group.value?.status === 'explained')
    return isZeroAmount(group.value.difference) ? '账面已对平' : '差额已解释'
  return group.value?.status === 'unexplained' ? '存在未解释差额' : '数据待补全'
})
</script>

<template>
  <section
    v-if="group"
    class="panel balance-reconciliation"
  >
    <div class="reconciliation-heading">
      <h2>
        <ListChecks :size="17" />
        余额对账
        <HelpTooltip
          text="将当前筛选订单的已核算金额，加上范围外订单及其他已发布收支，衔接到全店财务账本，再核对 WB 账户余额。已解释差额不表示两个统计范围的金额必须相同；待结算订单仍需后续跟踪。"
        />
      </h2>
      <select
        v-if="groups.length > 1"
        v-model="selected"
        aria-label="对账店铺与币种"
      >
        <option
          v-for="row in groups"
          :key="key(row)"
          :value="key(row)"
        >
          {{ row.store_name }} · {{ row.currency }}
        </option>
      </select>
      <span :class="['reconciliation-state', { resolved: group.status === 'explained' }]">
        {{ stateLabel }}
      </span>
      <button
        class="btn"
        :disabled="loading"
        @click="$emit('all')"
      >
        查看全店订单
      </button>
      <button
        class="btn"
        :disabled="loading"
        @click="$emit('inspect', group)"
      >
        对账明细
        <ArrowRight :size="14" />
      </button>
    </div>
    <div
      class="reconciliation-equation"
      :aria-busy="loading"
    >
      <span>
        所选已核算订单
        <b>{{ formatDecimalAmount(group.selected_net, group.currency) }}</b>
      </span>
      <span
        v-for="category in group.categories"
        :key="category.key"
      >
        {{ category.label }}
        <small v-if="category.order_references">({{ category.order_references }} 笔)</small>
        <b>{{ signedReconciliationAmount(category.net_amount, group.currency) }}</b>
      </span>
      <span class="reconciliation-target">
        WB 账户余额
        <b>
          {{
            group.account_balance === null
              ? '尚未获取'
              : formatDecimalAmount(group.account_balance, group.currency)
          }}
        </b>
      </span>
      <span>
        未解释差额
        <b>
          {{
            group.unexplained_amount === null
              ? '暂不可计算'
              : formatDecimalAmount(group.unexplained_amount, group.currency)
          }}
        </b>
        <HelpTooltip
          :text="`余额获取于 ${formatDate(group.balance_at)}。报表期间 ${group.report_date_from || '未知'} 至 ${group.report_date_to || '未知'}。未解释差额=账户余额−已同步账本净额，不会自动记成其他费用或分摊给某笔订单。`"
        />
      </span>
    </div>
    <p
      v-if="group.status !== 'explained'"
      class="reconciliation-warning"
    >
      {{
        group.balance_error ||
        (group.status === 'incomplete'
          ? '部分金额或账户数据尚未完整，暂不能判定对平。'
          : pendingEvidence
            ? `已获取本次最新可用报表（截至 ${group.report_date_to}），差额待官方凭证，未计入订单或费用。`
            : '余额或报表存在差异，请手动同步财务后查看核对结果。')
      }}
      <span v-if="group.report_mismatched_count">
        {{ group.report_mismatched_count }} 份报表金额不一致。
      </span>
    </p>
  </section>
</template>
