<script setup lang="ts">
import { ref } from 'vue'
import { Store as StoreIcon } from 'lucide-vue-next'
import { saveStore } from '../../../api/wb'
import type { Store, StoreInput } from '../../../types/wb'
import { errorMessage } from '../../../composables/useNotification'
import DetailDrawer from '../../../components/common/DetailDrawer.vue'

const props = defineProps<{ store: Store | null }>()
const emit = defineEmits<{ close: []; saved: [] }>()
const saving = ref(false)
const error = ref('')
const form = ref<StoreInput>({
  name: props.store?.name || '',
  domain: props.store?.domain || 'wildberries.cn',
  enabled: props.store?.enabled ?? true,
  api_token: '',
})

async function submit() {
  saving.value = true
  error.value = ''

  try {
    await saveStore({ ...form.value, api_token: form.value.api_token || null }, props.store?.id)
    form.value.api_token = ''
    emit('saved')
  } catch (cause) {
    error.value = errorMessage(cause)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <DetailDrawer
    :title="store ? '编辑店铺' : '添加店铺'"
    @close="emit('close')"
  >
    <form
      class="form"
      @submit.prevent="submit"
    >
      <div class="form-intro">
        <StoreIcon :size="26" />
        <p>为店铺设置独立授权。店铺间的商品、订单与同步进度互不影响。</p>
      </div>
      <label>
        店铺名称
        <input
          v-model.trim="form.name"
          maxlength="50"
          required
          placeholder="例如：WB 中国一店"
        />
      </label>
      <label>
        API 区域
        <select v-model="form.domain">
          <option value="wildberries.cn">中国区域 · wildberries.cn</option>
          <option value="wildberries.ru">俄罗斯区域 · wildberries.ru</option>
        </select>
      </label>
      <label>
        API 密钥
        <span
          v-if="store"
          class="muted"
        >
          （留空保留原密钥）
        </span>
        <textarea
          v-model.trim="form.api_token"
          :required="!store"
          maxlength="4096"
          autocomplete="off"
          spellcheck="false"
          rows="5"
          placeholder="粘贴此店铺的 WB API 密钥"
        />
      </label>
      <p class="field-help">
        需拥有 Content（商品）和 Marketplace（订单）权限。密钥保存后无法从页面查看。
      </p>
      <label class="checkbox-label">
        <input
          v-model="form.enabled"
          type="checkbox"
        />
        启用此店铺
      </label>
      <p
        v-if="error"
        class="error-message"
        role="alert"
      >
        {{ error }}
      </p>
      <div class="form-actions">
        <button
          type="button"
          class="btn"
          @click="emit('close')"
        >
          取消
        </button>
        <button
          class="btn primary"
          :disabled="saving"
        >
          {{ saving ? '正在保存…' : '保存店铺' }}
        </button>
      </div>
    </form>
  </DetailDrawer>
</template>
