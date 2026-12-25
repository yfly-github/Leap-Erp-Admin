<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref } from 'vue'

import { useRoute, useRouter } from 'vue-router'

import { storeToRefs } from 'pinia'

import {
  BarChart3,
  ChevronDown,
  LogOut,
  Package,
  X,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Store,
} from 'lucide-vue-next'

import { useWorkspaceStore } from '../stores/workspace'

import { useAuthStore } from '../stores/auth'

import { useNotification } from '../composables/useNotification'

const route = useRoute()

const router = useRouter()

const workspace = useWorkspaceStore()

const auth = useAuthStore()

const { notify } = useNotification()

const { stores, selectedStoreId, stats, error } = storeToRefs(workspace)

const nav = [
  { path: '/analytics', label: '订单统计', icon: BarChart3 },

  { path: '/stores', label: '店铺管理', icon: Store },

  { path: '/products', label: '商品管理', icon: Package },

  { path: '/orders', label: '订单管理', icon: ShoppingBag },

  { path: '/sync', label: '同步记录', icon: RefreshCw },
]

let timer: ReturnType<typeof setInterval>

const showLogoutConfirm = ref(false)
const logoutPanel = ref<HTMLElement | null>(null)
const cancelLogoutButton = ref<HTMLButtonElement | null>(null)
let logoutTrigger: HTMLElement | null = null
let previousBodyOverflow = ''

function openLogoutConfirm(event: MouseEvent) {
  logoutTrigger = event.currentTarget as HTMLElement
  showLogoutConfirm.value = true
  void nextTick(async () => {
    previousBodyOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', handleLogoutKeydown)
    cancelLogoutButton.value?.focus()
  })
}

function closeLogoutConfirm() {
  document.removeEventListener('keydown', handleLogoutKeydown)
  document.body.style.overflow = previousBodyOverflow
  showLogoutConfirm.value = false
  logoutTrigger?.focus()
}

function handleLogoutKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    closeLogoutConfirm()
    return
  }
  if (event.key !== 'Tab' || !logoutPanel.value) return
  const focusable = [
    ...logoutPanel.value.querySelectorAll<HTMLElement>('button:not(:disabled)'),
  ]
  const first = focusable[0]
  const last = focusable.at(-1)
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last?.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first?.focus()
  }
}

function confirmLogout() {
  document.removeEventListener('keydown', handleLogoutKeydown)
  document.body.style.overflow = previousBodyOverflow
  showLogoutConfirm.value = false
  workspace.clear()
  auth.logout()
  void router.replace('/login')
}

function changeStore(event: Event) {
  workspace.selectStore((event.target as HTMLSelectElement).value)
}

onMounted(async () => {
  await workspace.refresh().catch(() => {})

  timer = setInterval(() => {
    if (!document.hidden) void workspace.refresh().catch(() => {})
  }, 6000)
})

onUnmounted(() => {
  clearInterval(timer)
  if (showLogoutConfirm.value) {
    document.removeEventListener('keydown', handleLogoutKeydown)
    document.body.style.overflow = previousBodyOverflow
  }
})
</script>

<template>
  <div class="workspace">
    <aside class="sidebar">
      <RouterLink
        to="/stores"
        class="brand"
      >
        <span class="brand-mark">L</span>

        Leap

        <span class="brand-erp">ERP</span>
      </RouterLink>

      <div class="workspace-label">
        工作空间

        <span>WB</span>
      </div>

      <nav>
        <RouterLink
          v-for="item in nav"
          :key="item.path"
          :to="item.path"
        >
          <component
            :is="item.icon"
            :size="19"
          />

          {{ item.label }}

          <span
            v-if="item.path === '/stores'"
            class="nav-count"
          >
            {{ stores.length }}
          </span>
        </RouterLink>
      </nav>

      <div class="sidebar-note">
        <ShieldCheck :size="21" />

        <strong>每家店铺，独立管理</strong>

        <p>授权与同步进度分开保存，切换店铺即可查看对应数据。</p>
      </div>

      <button
        class="account"
        @click="openLogoutConfirm"
      >
        <span class="avatar">管</span>

        <span>
          <strong>管理员</strong>

          <small>退出工作台</small>
        </span>

        <LogOut :size="16" />
      </button>
    </aside>

    <div class="main-shell">
      <header class="topbar">
        <div class="breadcrumb">
          工作空间

          <span>/</span>

          <strong>{{ route.meta.title }}</strong>
        </div>

        <div class="top-actions">
          <div class="store-filter">
            <Store :size="17" />

            <select
              aria-label="当前店铺"
              :value="selectedStoreId"
              @change="changeStore"
            >
              <option value="">全部店铺</option>

              <option
                v-for="store in stores"
                :key="store.id"
                :value="store.id"
              >
                {{ store.name }}{{ store.enabled ? '' : '（已停用）' }}
              </option>
            </select>

            <ChevronDown :size="15" />
          </div>

          <span class="connection">
            <i />

            店铺工作台
          </span>

          <span class="top-divider" />

          <div class="avatar small">管</div>
        </div>
      </header>

      <main>
        <div
          v-if="error"
          class="error-banner"
          role="alert"
        >
          {{ error }}

          <button
            class="text-button"
            @click="workspace.refresh().catch(() => {})"
          >
            重新连接
          </button>
        </div>

        <div
          v-if="route.path === '/stores'"
          class="stat-grid"
        >
          <div class="stat-card">
            <span class="stat-icon blue"><Store /></span>

            <div>
              <p>已连接店铺</p>

              <strong>
                {{ stores.length }}

                <small>家</small>
              </strong>

              <span class="stat-caption">{{ stats.enabled }} 家店铺已启用</span>
            </div>
          </div>

          <div class="stat-card">
            <span class="stat-icon purple"><Package /></span>

            <div>
              <p>商品总数</p>

              <strong>
                {{ stats.products.toLocaleString() }}

                <small>件</small>
              </strong>

              <span class="stat-caption">已同步至工作台</span>
            </div>
          </div>

          <div class="stat-card">
            <span class="stat-icon orange"><ShoppingBag /></span>

            <div>
              <p>FBS 订单</p>

              <strong>
                {{ stats.orders.toLocaleString() }}

                <small>笔</small>
              </strong>

              <span class="stat-caption">累计同步的订单记录</span>
            </div>
          </div>
        </div>

        <RouterView />

        <footer>
          Leap ERP

          <span>·</span>

          店铺数据，清晰有序
        </footer>
      </main>
    </div>

    <Teleport to="body">
      <div
        v-if="showLogoutConfirm"
        class="logout-confirm-backdrop"
        @click.self="closeLogoutConfirm"
      >
        <section
          ref="logoutPanel"
          class="logout-confirm"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="logout-confirm-title"
          aria-describedby="logout-confirm-desc"
        >
          <button
            type="button"
            class="icon-button logout-confirm-close"
            aria-label="取消退出"
            @click="closeLogoutConfirm"
          >
            <X :size="18" />
          </button>

          <span class="logout-confirm-icon">
            <LogOut :size="22" />
          </span>

          <h2 id="logout-confirm-title">确认退出工作台？</h2>
          <p id="logout-confirm-desc">
            本次登录会话将被清除，需要重新登录后才能继续使用。店铺授权与已同步数据不受影响。
          </p>

          <div class="logout-confirm-actions">
            <button
              ref="cancelLogoutButton"
              type="button"
              class="btn"
              @click="closeLogoutConfirm"
            >
              取消
            </button>
            <button
              type="button"
              class="btn danger"
              @click="confirmLogout"
            >
              确认退出
            </button>
          </div>
        </section>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.logout-confirm-backdrop {
  position: fixed;
  inset: 0;
  z-index: 70;
  display: grid;
  place-items: center;
  padding: 20px;
  background: rgb(21 33 60 / 32%);
  backdrop-filter: blur(2px);
}

.logout-confirm {
  position: relative;
  width: min(380px, 100%);
  padding: 28px 26px 24px;
  border: 1px solid #e6ebf4;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 24px 60px rgb(23 36 61 / 22%);
  text-align: center;
}

.logout-confirm-close {
  position: absolute;
  top: 12px;
  right: 12px;
}

.logout-confirm-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  margin-bottom: 14px;
  border-radius: 50%;
  color: #b66d64;
  background: #fff1ee;
}

.logout-confirm h2 {
  margin: 0 0 8px;
  color: #243b5b;
  font-size: 16px;
  font-weight: 650;
}

.logout-confirm p {
  margin: 0;
  color: #8291a9;
  font-size: 12px;
  line-height: 1.75;
}

.logout-confirm-actions {
  display: flex;
  justify-content: center;
  gap: 10px;
  margin-top: 22px;
}

.logout-confirm-actions .btn {
  min-width: 96px;
  padding: 10px 18px;
  font-size: 12px;
}
</style>
