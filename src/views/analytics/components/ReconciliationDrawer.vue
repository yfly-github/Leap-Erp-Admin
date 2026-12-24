<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { FileSearch, RefreshCw } from 'lucide-vue-next'
import DetailDrawer from '../../../components/common/DetailDrawer.vue'
import Pagination from '../../../components/common/Pagination.vue'
import { fetchReconciliationRecords } from '../../../api/reconciliation'
import { errorMessage } from '../../../composables/useNotification'
import ReconciliationOverview from './ReconciliationOverview.vue'
import ReconciliationRecord from './ReconciliationRecord.vue'
import type { PageQuery } from '../../../types/wb'
import type {
  ReconciliationBucket,
  ReconciliationGroup,
  ReconciliationPage,
} from '../../../types/reconciliation'

const props = defineProps<{ group: ReconciliationGroup; query: Partial<PageQuery> }>()
defineEmits<{ close: [] }>()
const bucket = ref<ReconciliationBucket>(props.group.categories[0]?.key || 'selected')
const page = ref(1)
const pageSize = ref(20)
const refresh = ref(0)
const data = ref<ReconciliationPage | null>(null)
const loading = ref(false)
const error = ref('')
const options = computed(() => [
  { key: 'selected' as const, label: '所选订单已核算收支' },
  ...props.group.categories,
])
watch([bucket, pageSize], () => {
  page.value = 1
})
watch(
  [bucket, page, pageSize, refresh],
  async (_, __, onCleanup) => {
    const controller = new AbortController()
    let cancelled = false
    onCleanup(() => {
      cancelled = true
      controller.abort()
    })
    loading.value = true
    error.value = ''
    data.value = null
    try {
      const result = await fetchReconciliationRecords(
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
      <ReconciliationOverview :group="group" />
      <div class="recon-toolbar">
        <label>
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
        <button
          class="icon-button"
          :disabled="loading"
          aria-label="刷新对账明细"
          title="刷新对账明细"
          @click="refresh++"
        >
          <RefreshCw
            :size="16"
            :class="{ spin: loading }"
          />
        </button>
      </div>
      <div class="recon-list-heading">
        <h3>
          财务记账记录
          <span v-if="data">{{ data.total }}</span>
        </h3>
        <span>按记账日期排列</span>
      </div>
      <p class="recon-hint">销售、物流和罚款按原始记录分行展示，展开可核对费用与凭证。</p>
      <div
        v-if="loading"
        class="recon-list-message"
        role="status"
      >
        <RefreshCw
          class="spin"
          :size="19"
        />
        <span>正在读取对账记录…</span>
      </div>
      <div
        v-else-if="error"
        class="recon-list-message error"
        role="alert"
      >
        <span>{{ error }}</span>
        <button
          class="btn"
          @click="refresh++"
        >
          重新读取
        </button>
      </div>
      <template v-else-if="data">
        <div
          v-if="data.items.length"
          class="recon-records"
        >
          <ReconciliationRecord
            v-for="row in data.items"
            :key="row.report_id + ':' + row.row_id"
            :row="row"
          />
        </div>
        <div
          v-else
          class="recon-list-message"
        >
          <FileSearch :size="28" />
          <span>此类暂无财务记录</span>
        </div>
        <Pagination
          v-model:page="page"
          v-model:size="pageSize"
          :total="data.total"
          adjustable
        />
      </template>
    </div>
  </DetailDrawer>
</template>
