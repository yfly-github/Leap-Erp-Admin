<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ArrowLeft, FileSearch, RefreshCw } from 'lucide-vue-next'
import HelpTooltip from '../../../components/common/HelpTooltip.vue'
import DetailDrawer from '../../../components/common/DetailDrawer.vue'
import Pagination from '../../../components/common/Pagination.vue'
import { fetchReconciliationOrders } from '../../../api/reconciliation'
import {
  reconciliationScopeContext,
  reconciliationScopeKey,
} from '../../../utils/reconciliationScope'
import { errorMessage } from '../../../composables/useNotification'
import ReconciliationScope from './ReconciliationScope.vue'
import ReconciliationRecordSummary from './ReconciliationRecordSummary.vue'
import ReconciliationOverview from './ReconciliationOverview.vue'
import ReconciliationOrderCard from './ReconciliationOrderCard.vue'
import type { PageQuery } from '../../../types/wb'
import type {
  ReconciliationBucket,
  ReconciliationGroup,
  ReconciliationOrderPage,
} from '../../../types/reconciliation'

const props = withDefaults(
  defineProps<{
    group: ReconciliationGroup
    query: Partial<PageQuery>
    scopeLoading?: boolean
    scopeError?: string
  }>(),
  { scopeLoading: false, scopeError: '' },
)
const emit = defineEmits<{ close: []; refreshScope: [] }>()
const start = defineModel<string>('start', { required: true })
const end = defineModel<string>('end', { required: true })
const timeField = defineModel<'ordered_at' | 'signed_at'>('timeField', { required: true })
const bucket = ref<ReconciliationBucket>('selected')
const page = ref(1)
const pageSize = ref(20)
const refresh = ref(0)
const data = ref<ReconciliationOrderPage | null>(null)
const loading = ref(false)
const error = ref('')
const busy = computed(() => props.scopeLoading || loading.value)
const displayError = computed(() => props.scopeError || error.value)
function retry() {
  if (props.scopeError) emit('refreshScope')
  else refresh.value++
}
const scopeKey = computed(() =>
  reconciliationScopeKey({
    ...props.query,
    store_id: props.group.store_id,
    currency: props.group.currency,
  }),
)
const context = computed(() => reconciliationScopeContext(bucket.value))
const options = computed(() => [
  { key: 'selected' as const, label: '所选范围内已核算收支' },
  ...props.group.categories.filter((category) => category.key !== 'outside'),
])
const groupUnit = computed(() =>
  bucket.value === 'ambiguous' || bucket.value === 'unmatched' ? '组收支' : '笔订单',
)
watch(
  () => props.group.categories,
  (values) => {
    if (bucket.value !== 'selected' && !values.some((item) => item.key === bucket.value))
      bucket.value = 'selected'
  },
)
watch(scopeKey, () => {
  bucket.value = 'selected'
})
watch([bucket, pageSize, scopeKey], () => {
  page.value = 1
})
watch(
  [
    bucket,
    page,
    pageSize,
    refresh,
    () => props.query,
    () => props.scopeLoading,
    () => props.scopeError,
  ],
  async (_, __, onCleanup) => {
    const controller = new AbortController()
    let cancelled = false
    onCleanup(() => {
      cancelled = true
      controller.abort()
    })
    error.value = ''
    data.value = null
    if (props.scopeLoading || props.scopeError) {
      loading.value = false
      return
    }
    loading.value = true
    try {
      const result = await fetchReconciliationOrders(
        {
          ...props.query,
          store_id: props.group.store_id,
          currency: props.group.currency,
          bucket: bucket.value,
          page: page.value,
          page_size: pageSize.value,
        },
        controller.signal,
      )
      if (!cancelled) data.value = result
    } catch (cause) {
      if (!cancelled) error.value = errorMessage(cause)
    } finally {
      if (!cancelled) loading.value = false
    }
  },
  { immediate: true },
)
</script>

<template>
  <DetailDrawer
    title="余额对账明细"
    panel-class="reconciliation-drawer"
    @close="$emit('close')"
  >
    <div class="recon-content">
      <ReconciliationScope
        :query="query"
        v-model:start="start"
        v-model:end="end"
        v-model:time-field="timeField"
      />
      <ReconciliationOverview
        v-if="!scopeLoading && !scopeError"
        :group="group"
        @inspect-outside="bucket = 'outside'"
      />
      <div class="recon-toolbar">
        <div class="recon-filter-row">
          <template v-if="bucket === 'outside'">
            <button
              type="button"
              class="recon-back-to-selected"
              @click="bucket = 'selected'"
            >
              <ArrowLeft :size="14" />
              返回当前筛选订单
            </button>
            <span class="recon-active-scope">范围外订单收支</span>
          </template>
          <label v-else-if="options.length > 1">
            <span>明细范围</span>
            <select
              v-model="bucket"
              aria-label="对账明细范围"
            >
              <option
                v-for="option in options"
                :key="option.key"
                :value="option.key"
              >
                {{ option.label }}
              </option>
            </select>
          </label>
          <span
            v-else
            class="recon-active-scope"
          >
            当前筛选订单收支
          </span>
          <button
            class="icon-button"
            :disabled="busy"
            aria-label="刷新对账明细"
            title="刷新对账明细"
            @click="retry"
          >
            <RefreshCw
              :size="16"
              :class="{ spin: busy }"
            />
          </button>
        </div>
      </div>
      <div
        v-if="context.notice"
        class="recon-scope-notice"
        role="note"
      >
        <span>{{ context.notice }}</span>
        <button
          v-if="bucket !== 'outside'"
          type="button"
          @click="bucket = 'selected'"
        >
          返回所选范围
        </button>
      </div>
      <ReconciliationRecordSummary
        v-if="!busy && !displayError && data?.meta?.summary.rows"
        :meta="data.meta"
        :label="bucket === 'selected' ? '收支构成' : context.title"
        :help="context.help"
        :group-unit="groupUnit"
        :show-net="bucket !== 'selected'"
      />
      <div class="recon-list-heading">
        <h3>
          订单收支
          <HelpTooltip
            text="按订单汇总收支。一笔订单可包含销售回款、物流扣费、退款等多条收支明细。例如2笔订单各有1条回款和1条物流扣费，共4条明细。展开后可核对原始凭证，净额未扣采购成本。"
          />
        </h3>
        <span v-if="data?.meta">按最近记账日期排序</span>
      </div>
      <div
        v-if="busy"
        class="recon-list-message"
        role="status"
      >
        <RefreshCw
          class="spin"
          :size="19"
        />
        <span>{{ scopeLoading ? '正在同步更新核算与明细…' : '正在读取对账记录…' }}</span>
      </div>
      <div
        v-else-if="displayError"
        class="recon-list-message error"
        role="alert"
      >
        <span>{{ displayError }}</span>
        <button
          class="btn"
          @click="retry"
        >
          重新读取
        </button>
      </div>
      <template v-else-if="data">
        <div
          v-if="data.items.length"
          class="recon-records"
        >
          <ReconciliationOrderCard
            v-for="row in data.items"
            :key="row.key"
            :order="row"
          />
        </div>
        <div
          v-else
          class="recon-list-message"
        >
          <FileSearch :size="28" />
          <span>
            {{
              bucket === 'selected'
                ? '所选范围暂无已核算流水，未结算订单将在财务明细发布后更新。'
                : '当前明细范围内暂无财务记录'
            }}
          </span>
        </div>
        <Pagination
          v-model:page="page"
          v-model:size="pageSize"
          :total="data.total"
          :unit="groupUnit"
          :size-unit="groupUnit === '笔订单' ? '单' : '组'"
          adjustable
        />
      </template>
    </div>
  </DetailDrawer>
</template>
