<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue'
import type { Product, SyncJob } from '../../../types/wb'
import type { ProductValidation } from '../../../types/products'
import { fetchProductActions, fetchProductValidation } from '../../../api/products'
import { errorMessage } from '../../../composables/useNotification'
import { formatDate } from '../../../utils/format'
import { productActionLabels } from '../../../utils/labels'

const props = defineProps<{ product: Product; refreshKey: number }>()
const jobs = ref<SyncJob[]>([])
const validation = ref<ProductValidation | null>(null)
const error = ref('')
const checking = ref(false)
let timer: ReturnType<typeof setInterval>
let controller: AbortController | undefined
const validationController = new AbortController()

async function load() {
  controller?.abort()
  const active = new AbortController()
  controller = active
  try {
    const result = await fetchProductActions(
      props.product.store_id,
      props.product.nmID,
      active.signal,
    )
    if (!active.signal.aborted) {
      jobs.value = result
      error.value = ''
    }
  } catch (cause) {
    if (!active.signal.aborted) error.value = errorMessage(cause)
  }
}
async function checkValidation() {
  checking.value = true
  error.value = ''
  try {
    validation.value = await fetchProductValidation(
      props.product.store_id,
      props.product.nmID,
      validationController.signal,
    )
  } catch (cause) {
    if (!validationController.signal.aborted) error.value = errorMessage(cause)
  } finally {
    checking.value = false
  }
}
watch(() => props.refreshKey, load)
onMounted(() => {
  void load()
  timer = setInterval(() => {
    if (!document.hidden) void load()
  }, 4000)
})
onUnmounted(() => {
  clearInterval(timer)
  controller?.abort()
  validationController.abort()
})
</script>
<template>
  <section class="product-operation-history">
    <div class="product-operation-heading">
      <h3>最近操作</h3>
      <button
        type="button"
        class="text-button"
        :disabled="checking"
        @click="checkValidation"
      >
        {{ checking ? '正在查询…' : '查看平台校验错误' }}
      </button>
    </div>
    <p
      v-if="error"
      role="alert"
      class="error-message"
    >
      {{ error }}
    </p>
    <p
      v-if="!jobs.length"
      class="field-help"
    >
      暂无商品操作记录。
    </p>
    <article
      v-for="job in jobs"
      :key="job.id"
      class="product-operation-record"
    >
      <strong>#{{ job.id }} · {{ productActionLabels[job.mode] || job.mode }}</strong>
      <span :class="['badge', job.status]">
        {{
          job.status === 'queued'
            ? '排队中'
            : job.status === 'running'
              ? '处理中'
              : job.status === 'success'
                ? 'WB 已受理'
                : '操作未完成'
        }}
      </span>
      <small>
        {{ formatDate(job.created_at) }} · 已提交 {{ job.processed }} /
        {{ job.steps_total || 1 }} 步
      </small>
      <p
        v-if="job.error"
        class="error-message"
      >
        {{ job.error }}
      </p>
      <p
        v-else-if="job.status === 'success'"
        class="field-help"
      >
        平台受理后异步生效，请重新读取平台资料或库存确认。
      </p>
    </article>
    <div
      v-if="validation"
      class="product-validation"
    >
      <p class="field-help">{{ validation.note }}</p>
      <p
        v-if="!validation.items.length"
        class="field-help"
      >
        当前查询范围内未发现该商品的错误记录。
      </p>
      <article
        v-for="(batch, index) in validation.items"
        :key="index"
      >
        <time>{{ formatDate(batch.updated_at) }}</time>
        <ul>
          <li
            v-for="message in batch.messages"
            :key="message"
          >
            {{ message }}
          </li>
        </ul>
      </article>
    </div>
  </section>
</template>
