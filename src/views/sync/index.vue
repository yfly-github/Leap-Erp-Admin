<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { RefreshCw, RotateCcw } from 'lucide-vue-next'
import { fetchJobs, retryJob } from '../../api/wb'
import { useWorkspaceStore } from '../../stores/workspace'
import { useNotification, errorMessage } from '../../composables/useNotification'
import { formatDate } from '../../utils/format'
import { jobLabels, productActionLabels, resourceLabels } from '../../utils/labels'
import type { SyncJob } from '../../types/wb'
import EmptyState from '../../components/common/EmptyState.vue'
import Pagination from '../../components/common/Pagination.vue'

const workspace = useWorkspaceStore()
const { selectedStoreId } = storeToRefs(workspace)
const { notify } = useNotification()
const jobs = ref<SyncJob[]>([])
const loading = ref(false)
const error = ref('')
const retrying = ref<number | null>(null)
const page = ref(1)
const pageSize = ref(20)
const totalPages = computed(() => Math.max(1, Math.ceil(jobs.value.length / pageSize.value)))
const pagedJobs = computed(() =>
  jobs.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value),
)
let timer: ReturnType<typeof setInterval>
let controller: AbortController | undefined
let serial = 0

async function load() {
  controller?.abort()
  controller = new AbortController()
  const current = ++serial
  loading.value = true
  error.value = ''
  try {
    const result = await fetchJobs(
      selectedStoreId.value ? Number(selectedStoreId.value) : undefined,
      controller.signal,
    )
    if (current === serial) jobs.value = result
  } catch (cause) {
    if (!(cause instanceof DOMException && cause.name === 'AbortError') && current === serial)
      error.value = errorMessage(cause)
  } finally {
    if (current === serial) loading.value = false
  }
}

async function retry(id: number) {
  retrying.value = id
  try {
    await retryJob(id)
    notify('任务已重新加入队列，将从上次完成的位置继续')
    await load()
    await workspace.refresh()
  } catch (cause) {
    notify(errorMessage(cause))
  } finally {
    retrying.value = null
  }
}

watch(totalPages, (pages) => {
  if (page.value > pages) page.value = pages
})
watch(selectedStoreId, () => {
  page.value = 1
  load()
})
onMounted(() => {
  void load()
  timer = setInterval(() => {
    if (!document.hidden) void load()
  }, 4000)
})
onUnmounted(() => {
  controller?.abort()
  clearInterval(timer)
})
</script>

<template>
  <section class="panel">
    <div class="panel-heading">
      <div>
        <h2>同步任务</h2>
        <p>最近 100 条同步与商品操作记录 · 自动更新进度</p>
      </div>
      <button
        class="btn"
        :disabled="loading"
        @click="load"
      >
        <RefreshCw
          :size="16"
          :class="{ spin: loading }"
        />
        刷新记录
      </button>
    </div>
    <div
      v-if="error"
      class="error-banner"
      role="alert"
    >
      {{ error }}
    </div>
    <div
      v-if="jobs.length"
      class="table-scroll"
    >
      <table>
        <thead>
          <tr>
            <th>任务</th>
            <th>所属店铺</th>
            <th>状态</th>
            <th>已处理</th>
            <th>创建 / 完成时间</th>
            <th class="right">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="job in pagedJobs"
            :key="job.id"
          >
            <td>
              <strong>
                {{
                  job.kind === 'product-write'
                    ? productActionLabels[job.mode] || '商品操作'
                    : resourceLabels[job.kind] || '数据同步'
                }}
              </strong>
              <small class="cell-sub">
                #{{ job.id }} ·
                {{
                  job.kind === 'product-write'
                    ? 'WB ' + job.product_id
                    : job.mode === 'incremental'
                      ? '增量更新'
                      : '全量读取'
                }}
              </small>
              <small
                v-if="job.kind === 'orders' && job.range_from && job.range_to"
                class="cell-sub"
              >
                读取范围 {{ formatDate(job.range_from).slice(0, 10) }} —
                {{ formatDate(job.range_to).slice(0, 10) }}
              </small>
            </td>
            <td>
              <span class="store-chip">{{ workspace.storeName(job.store_id) }}</span>
            </td>
            <td>
              <span :class="['badge', job.status]">
                <RefreshCw
                  v-if="job.status === 'running'"
                  :size="12"
                  class="spin"
                />
                {{
                  job.kind === 'product-write' && job.status === 'success'
                    ? 'WB 已受理'
                    : jobLabels[job.status]
                }}
              </span>
              <small
                v-if="job.error"
                class="cell-sub failure-detail"
              >
                {{ job.error }}
              </small>
            </td>
            <td class="number">
              {{ job.processed.toLocaleString() }} {{ job.kind === 'product-write' ? '步' : '条' }}
            </td>
            <td class="date-cell">
              {{ formatDate(job.created_at) }}
              <small class="cell-sub">
                {{ job.finished_at ? formatDate(job.finished_at) : '尚未完成' }}
              </small>
            </td>
            <td class="right">
              <button
                v-if="job.status === 'failed' && job.kind !== 'product-write'"
                class="text-button"
                :disabled="retrying === job.id"
                @click="retry(job.id)"
              >
                <RotateCcw :size="14" />
                重试任务
              </button>
              <span
                v-else
                class="muted"
              >
                —
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <Pagination
      v-if="jobs.length"
      v-model:page="page"
      v-model:size="pageSize"
      :total="jobs.length"
      adjustable
      unit="条记录"
    />
    <EmptyState
      v-else-if="!loading && !error"
      title="尚无同步记录"
      description="从店铺、商品或订单页面发起同步后，可在这里跟踪进度。"
    />
  </section>
  <div class="info-strip">
    <span class="info-icon"><RefreshCw :size="18" /></span>
    <div>
      <strong>任务不会因关闭页面而停止</strong>
      <p>
        同步由后端执行。商品编辑与上下架会记录各步骤进度；写入时意外中断会停止重放，请重新读取平台数据确认。普通数据同步会在占用到期后继续。
      </p>
    </div>
  </div>
</template>
