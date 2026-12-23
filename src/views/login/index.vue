<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ArrowUpRight, ShieldCheck, Store } from 'lucide-vue-next'
import { useAuthStore } from '../../stores/auth'
import { errorMessage } from '../../composables/useNotification'

const router = useRouter()
const auth = useAuthStore()
const password = ref('')
const loading = ref(false)
const error = ref('')

async function submit() {
  loading.value = true
  error.value = ''

  try {
    await auth.login(password.value)
    password.value = ''
    await router.replace('/stores')
  } catch (cause) {
    error.value = errorMessage(cause)
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login-shell">
    <div class="login-story">
      <div class="brand">
        <span class="brand-mark">L</span>
        Leap
        <span class="brand-erp">ERP</span>
      </div>
      <div>
        <span class="eyebrow">WILDBERRIES WORKSPACE</span>
        <h1>
          每一家店铺，
          <br />
          都在掌握之中。
        </h1>
        <p>
          连接店铺、管理商品、跟进订单。
          <br />
          在一个工作台，保持业务有序运转。
        </p>
        <div class="login-badges">
          <span>
            <ShieldCheck :size="17" />
            授权安全保存
          </span>
          <span>
            <Store :size="17" />
            多店铺独立同步
          </span>
        </div>
      </div>
      <small>Leap ERP · 为跨境业务而构建</small>
    </div>
    <form
      class="login-card"
      @submit.prevent="submit"
    >
      <span class="pill">店铺工作台</span>
      <h2>欢迎回来</h2>
      <p class="muted">输入后台访问口令，进入工作台。</p>
      <label for="admin-password">后台访问口令</label>
      <input
        id="admin-password"
        v-model="password"
        type="password"
        autocomplete="current-password"
        required
        placeholder="请输入访问口令"
      />
      <p
        v-if="error"
        role="alert"
        class="error-message"
      >
        {{ error }}
      </p>
      <button
        class="btn primary"
        :disabled="loading"
      >
        {{ loading ? '正在连接…' : '进入工作台' }}
        <ArrowUpRight :size="17" />
      </button>
      <p class="login-note">此处使用后台访问口令。店铺 API 密钥在进入后单独管理。</p>
    </form>
  </div>
</template>
