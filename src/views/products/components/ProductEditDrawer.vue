<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import type { Product } from '../../../types/wb'
import type { ProductSnapshot } from '../../../types/products'
import { fetchProductSnapshot, submitProductEdit } from '../../../api/products'
import {
  createProductForm,
  productChanges,
  dimensionFields,
  createProductRequest,
  type ProductForm,
} from '../../../utils/productEditing'
import { useWorkspaceStore } from '../../../stores/workspace'
import { errorMessage, useNotification } from '../../../composables/useNotification'
import DetailDrawer from '../../../components/common/DetailDrawer.vue'
import ProductOperationHistory from './ProductOperationHistory.vue'

const props = defineProps<{ product: Product }>()
defineEmits<{ close: []; submitted: [] }>()
const workspace = useWorkspaceStore()
const { notify } = useNotification()
const snapshot = ref<ProductSnapshot | null>(null)
const form = ref<ProductForm | null>(null)
const loading = ref(false)
const saving = ref(false)
const error = ref('')
const submitted = ref(false)
const refreshKey = ref(0)
let makeRequest = createProductRequest()
let controller: AbortController | undefined

async function load() {
  controller?.abort()
  const active = new AbortController()
  controller = active
  loading.value = true
  error.value = ''
  try {
    const data = await fetchProductSnapshot(
      props.product.store_id,
      props.product.nmID,
      active.signal,
    )
    if (!active.signal.aborted) {
      snapshot.value = data
      makeRequest = createProductRequest()
      form.value = createProductForm(data.card)
      submitted.value = false
    }
  } catch (cause) {
    if (!active.signal.aborted) {
      error.value = errorMessage(cause)
      form.value = null
    }
  } finally {
    if (!active.signal.aborted) loading.value = false
  }
}
async function save() {
  if (!snapshot.value || !form.value || submitted.value) return
  saving.value = true
  error.value = ''
  try {
    const changes = productChanges(snapshot.value.card, form.value)
    const body = makeRequest({ revision: snapshot.value.revision, changes })
    const job = await submitProductEdit(props.product.store_id, props.product.nmID, {
      ...body,
      revision: snapshot.value.revision,
      changes,
    })
    submitted.value = true
    refreshKey.value++
    notify(`商品修改已进入任务 #${job.id}，平台校验后生效`)
    workspace.revision++
  } catch (cause) {
    error.value = errorMessage(cause)
  } finally {
    saving.value = false
  }
}
onMounted(load)
onUnmounted(() => controller?.abort())
</script>

<template>
  <DetailDrawer
    title="编辑商品资料"
    @close="$emit('close')"
  >
    <div class="product-manage-heading">
      <span class="pill">{{ workspace.storeName(product.store_id) }}</span>
      <h2>WB {{ product.nmID }}</h2>
      <p class="field-help">
        读取平台最新资料后编辑。保存会提交到此店铺的 WB 商品卡，平台处理可能需要约 30 分钟。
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
      正在读取最新商品资料…
    </p>
    <p
      v-if="error"
      class="error-message"
      role="alert"
    >
      {{ error }}
    </p>
    <p
      v-if="submitted"
      class="product-action-notice"
    >
      修改已进入后台队列。可在下方查看处理结果，生效后重新读取资料确认。
    </p>
    <form
      v-if="form && !loading"
      class="product-edit-form"
      @submit.prevent="save"
    >
      <fieldset :disabled="saving || submitted">
        <label>
          商品标题
          <span>{{ [...form.title].length }} / 60</span>
          <input
            v-model="form.title"
            maxlength="60"
            required
          />
        </label>
        <div class="product-form-grid">
          <label>
            商家编码
            <input
              v-model="form.vendorCode"
              maxlength="255"
              required
            />
          </label>
          <label>
            品牌
            <input
              v-model="form.brand"
              maxlength="255"
            />
          </label>
        </div>
        <label>
          商品描述
          <span>{{ form.description.length }} 字</span>
          <textarea
            v-model="form.description"
            rows="8"
            maxlength="5000"
          />
        </label>
        <h3>包装尺寸与重量</h3>
        <div class="product-form-grid">
          <label
            v-for="field in dimensionFields"
            :key="field.key"
          >
            {{ field.label }}
            <input
              v-model.number="form.dimensions[field.key]"
              type="number"
              min="0"
              step="any"
            />
          </label>
        </div>
        <details
          v-if="form.attributes.length"
          class="product-attribute-editor"
        >
          <summary>编辑已有商品属性（{{ form.attributes.length }} 项）</summary>
          <p class="field-help">多值属性每行填写一个值；原有数字属性按数字保存。</p>
          <label
            v-for="attribute in form.attributes"
            :key="attribute.id"
          >
            {{ attribute.name }}
            <textarea
              v-model="attribute.text"
              rows="2"
              :aria-label="attribute.name"
            />
          </label>
        </details>
        <p class="field-help">可更新标题、编码、品牌、描述、包装信息和已有属性。</p>
        <button
          type="submit"
          class="btn primary"
          :disabled="saving || submitted"
        >
          {{ saving ? '正在提交…' : '保存并更新到 WB' }}
        </button>
      </fieldset>
    </form>
    <ProductOperationHistory
      :product="product"
      :refresh-key="refreshKey"
    />
  </DetailDrawer>
</template>
