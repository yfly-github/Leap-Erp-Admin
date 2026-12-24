<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'

import type { Product } from '../../../types/wb'

import type { ProductSnapshot, ProductWarehouse, ProductStock } from '../../../types/products'

import {
  fetchProductSnapshot,
  fetchProductWarehouses,
  fetchProductInventory,
  submitProductAvailability,
  submitProductRecovery,
} from '../../../api/products'

import { createProductRequest } from '../../../utils/productEditing'

import { useWorkspaceStore } from '../../../stores/workspace'

import { errorMessage, useNotification } from '../../../composables/useNotification'

import DetailDrawer from '../../../components/common/DetailDrawer.vue'

import ProductOperationHistory from './ProductOperationHistory.vue'

const props = defineProps<{ product: Product }>()

defineEmits<{ close: [] }>()

const workspace = useWorkspaceStore()

const { notify } = useNotification()

const mode = ref<'list' | 'delist' | 'recover'>(
  props.product.card_status === 'trash' ? 'recover' : 'list',
)

const snapshot = ref<ProductSnapshot | null>(null)

const warehouses = ref<ProductWarehouse[]>([])

const warehouseId = ref('')

const quantities = ref<Record<number, number | ''>>({})

const originalQuantities = ref<Record<number, number | null>>({})

const loading = ref(false)

const readingStock = ref(false)

const saving = ref(false)

const submitted = ref(false)

const error = ref('')

const refreshKey = ref(0)

let makeRequest = createProductRequest()

let controller: AbortController | undefined

let stockController: AbortController | undefined

const sizes = computed(() => snapshot.value?.card.sizes || [])

const canSubmit = computed(
  () =>
    snapshot.value && !loading.value && !saving.value && !submitted.value && !readingStock.value,
)

async function load() {
  controller?.abort()

  stockController?.abort()

  const active = new AbortController()

  controller = active

  loading.value = true

  error.value = ''

  snapshot.value = null

  warehouses.value = []

  quantities.value = {}

  originalQuantities.value = {}

  warehouseId.value = ''

  try {
    const [productRead, warehouseRead] = await Promise.allSettled([
      fetchProductSnapshot(props.product.store_id, props.product.nmID, active.signal),

      fetchProductWarehouses(props.product.store_id, props.product.nmID, active.signal),
    ])

    if (!active.signal.aborted) {
      if (productRead.status === 'rejected') throw productRead.reason

      snapshot.value = productRead.value

      submitted.value = false

      if (productRead.value.card_status === 'trash') mode.value = 'recover'

      if (warehouseRead.status === 'fulfilled') warehouses.value = warehouseRead.value
      else
        error.value =
          '仓库读取失败：' +
          errorMessage(warehouseRead.reason) +
          '。有 Content 权限时仍可恢复商品卡。'
    }
  } catch (cause) {
    if (!active.signal.aborted) error.value = errorMessage(cause)
  } finally {
    if (!active.signal.aborted) {
      loading.value = false

      readingStock.value = false
    }
  }
}

async function readInventory() {
  stockController?.abort()

  quantities.value = {}

  originalQuantities.value = {}

  if (!warehouseId.value) return

  const active = new AbortController()

  stockController = active

  readingStock.value = true

  error.value = ''

  try {
    const result = await fetchProductInventory(
      props.product.store_id,

      props.product.nmID,

      Number(warehouseId.value),

      active.signal,
    )

    if (!active.signal.aborted) {
      if (result.revision !== snapshot.value?.revision)
        throw new Error('平台商品资料已变化，请重新读取后操作')

      for (const stock of result.stocks) {
        originalQuantities.value[stock.chrt_id] = stock.amount

        quantities.value[stock.chrt_id] = stock.amount ?? ''
      }
    }
  } catch (cause) {
    if (!active.signal.aborted) error.value = errorMessage(cause)
  } finally {
    if (!active.signal.aborted) readingStock.value = false
  }
}

async function submit() {
  if (!snapshot.value || !canSubmit.value) return

  saving.value = true

  error.value = ''

  try {
    const revision = snapshot.value.revision

    let job

    if (mode.value === 'recover') {
      const request = makeRequest({ revision, action: 'recover' })

      job = await submitProductRecovery(props.product.store_id, props.product.nmID, {
        revision,

        request_id: request.request_id,
      })
    } else {
      const stocks: ProductStock[] = []

      if (mode.value === 'list') {
        if (snapshot.value.card_status === 'trash')
          throw new Error('请先恢复商品卡，等待平台生效后再上架')

        if (!warehouseId.value) throw new Error('请选择 FBS 仓库')

        for (const size of sizes.value) {
          const amount = quantities.value[size.chrtID]

          if (amount == null || amount === '') continue

          if (!Number.isInteger(amount) || amount < 0 || amount > 100000)
            throw new Error('库存须为 0 至 100000 的整数')

          if (amount !== originalQuantities.value[size.chrtID])
            stocks.push({ chrt_id: size.chrtID, amount })
        }

        if (!stocks.some((stock) => stock.amount > 0))
          throw new Error('请修改至少一个规格为正数库存，再确认上架')
      }

      const body = {
        revision,

        action: mode.value,

        ...(mode.value === 'list' ? { warehouse_id: Number(warehouseId.value), stocks } : {}),
      }

      const request = makeRequest(body)

      job = await submitProductAvailability(props.product.store_id, props.product.nmID, {
        ...body,

        request_id: request.request_id,
      })
    }

    submitted.value = true

    refreshKey.value++

    notify(`商品操作已进入任务 #${job.id}，请在下方查看各步骤结果`)

    workspace.revision++
  } catch (cause) {
    error.value = errorMessage(cause)
  } finally {
    saving.value = false
  }
}

onMounted(load)

onUnmounted(() => {
  controller?.abort()

  stockController?.abort()
})
</script>

<template>
  <DetailDrawer
    title="商品上下架"
    @close="$emit('close')"
  >
    <div class="product-manage-heading">
      <span class="pill">{{ workspace.storeName(product.store_id) }}</span>

      <h2>{{ product.title || product.vendorCode }}</h2>

      <p class="muted">WB {{ product.nmID }}</p>

      <p class="field-help">
        FBS 上下架通过卖家仓库存控制。平台审核、价格或商品限制也会影响可售状态；FBW 库存需在 WB
        单独处理。
      </p>

      <button
        type="button"
        class="btn"
        :disabled="loading || saving"
        @click="load"
      >
        重新读取平台资料
      </button>
    </div>

    <p
      v-if="loading"
      class="field-help"
      role="status"
    >
      正在读取平台商品与 FBS 仓库…
    </p>

    <p
      v-if="error"
      class="error-message"
      role="alert"
    >
      {{ error }}
    </p>

    <template v-if="snapshot && !loading">
      <div class="segmented-control">
        <button
          type="button"
          :class="{ active: mode === 'list' }"
          :disabled="saving || submitted || snapshot.card_status === 'trash'"
          @click="mode = 'list'"
        >
          上架 / 设置库存
        </button>

        <button
          type="button"
          :class="{ active: mode === 'delist' }"
          :disabled="saving || submitted"
          @click="mode = 'delist'"
        >
          FBS 下架
        </button>

        <button
          v-if="snapshot.card_status === 'trash'"
          type="button"
          :class="{ active: mode === 'recover' }"
          :disabled="saving || submitted"
          @click="mode = 'recover'"
        >
          恢复商品卡
        </button>
      </div>

      <div
        v-if="mode === 'recover'"
        class="product-action-notice"
      >
        此操作将商品从回收站恢复，合并商品编号可能变化。恢复成功后，请重新读取资料，再为实际有货的规格设置库存。
      </div>

      <div
        v-else-if="mode === 'delist'"
        class="product-action-notice warning"
      >
        将此商品全部 {{ sizes.length }} 个规格在 {{ warehouses.length }} 个可用 FBS 卖家仓的库存设为
        0。已有订单继续处理。

        <p>涉及仓库：{{ warehouses.map((row) => row.name).join('、') || '无可用仓库' }}</p>

        <p>商品保留在正常商品列表，可编辑资料并重新设置库存上架。</p>
      </div>

      <form
        v-else
        class="product-edit-form"
        @submit.prevent="submit"
      >
        <label>
          FBS 卖家仓库

          <select
            v-model="warehouseId"
            :disabled="saving || submitted || readingStock"
            @change="readInventory"
          >
            <option value="">请选择仓库</option>

            <option
              v-for="warehouse in warehouses"
              :key="warehouse.id"
              :value="String(warehouse.id)"
            >
              {{ warehouse.name }}（{{ warehouse.id }}）
            </option>
          </select>
        </label>

        <p
          v-if="readingStock"
          class="field-help"
          role="status"
        >
          正在读取库存，WB 接口有间隔限制，请稍候…
        </p>

        <div
          v-if="warehouseId && !readingStock"
          class="product-inventory-grid"
        >
          <label
            v-for="size in sizes"
            :key="size.chrtID"
          >
            {{ size.techSize || '均码' }} · {{ size.chrtID }}

            <small>{{ size.skus.join(' / ') }}</small>

            <input
              v-model.number="quantities[size.chrtID]"
              type="number"
              min="0"
              max="100000"
              step="1"
              :disabled="saving || submitted"
              placeholder="填写实际可售库存"
            />
          </label>
        </div>

        <p class="field-help">
          只提交已修改的库存，数量按填写值覆盖。请按实际可售数量填写；未返回的库存显示为空，不当作零库存。
        </p>
      </form>

      <p
        v-if="submitted"
        class="product-action-notice"
      >
        已提交后台任务，请在下方查看进度。写入结果不确定时，重新读取平台数据确认。
      </p>

      <button
        type="button"
        :class="['btn', mode === 'delist' ? 'danger' : 'primary']"
        :disabled="!canSubmit || (mode !== 'recover' && !warehouses.length)"
        @click="submit"
      >
        {{
          saving
            ? '正在提交…'
            : mode === 'recover'
              ? '确认恢复商品卡'
              : mode === 'delist'
                ? '确认下架（全部 FBS 仓库存清零）'
                : '确认上架 / 更新库存'
        }}
      </button>
    </template>

    <ProductOperationHistory
      :product="product"
      :refresh-key="refreshKey"
    />
  </DetailDrawer>
</template>
