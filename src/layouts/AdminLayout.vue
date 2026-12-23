<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'

import { useRoute, useRouter } from 'vue-router'

import { storeToRefs } from 'pinia'

import {
  BarChart3,
  ChevronDown,
  LogOut,
  Package,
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

function logout() {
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

onUnmounted(() => clearInterval(timer))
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
        @click="logout"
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
  </div>
</template>
