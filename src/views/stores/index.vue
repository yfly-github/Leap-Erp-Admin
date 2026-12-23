<script setup lang="ts">
import { computed, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { ArrowUpRight, Edit3, Plus, RefreshCw, Search, ShieldCheck } from 'lucide-vue-next'
import { useWorkspaceStore } from '../../stores/workspace'
import { useNotification, errorMessage } from '../../composables/useNotification'
import { formatDate as date } from '../../utils/format'
import { jobLabels } from '../../utils/labels'
import type { Store, ResourceKind, SyncMode } from '../../types/wb'
import EmptyState from '../../components/common/EmptyState.vue'
import StoreFormDrawer from './components/StoreFormDrawer.vue'

const workspace = useWorkspaceStore()
const { stores, selectedStoreId: storeId } = storeToRefs(workspace)
const { notify } = useNotification()
const search = ref('')
const editing = ref<Store | null>(null)
const open = ref(false)
const selected = ref<number[]>([])
const busy = ref(false)

const visible = computed(() =>
  stores.value.filter(
    (store) =>
      (!storeId.value || String(store.id) === storeId.value) &&
      store.name.toLowerCase().includes(search.value.toLowerCase()),
  ),
)

function edit(store?: Store) {
  editing.value = store || null
  open.value = true
}

async function onSaved() {
  open.value = false
  await workspace.refresh()
  notify('店铺信息已保存')
}

async function syncStores(kind: ResourceKind, mode: SyncMode, ids?: number[]) {
  try {
    notify(await workspace.synchronize(kind, mode, ids))
  } catch (error) {
    notify(errorMessage(error))
  }
}

async function syncSelected() {
  busy.value = true
  try {
    await syncStores(
      'products',
      'incremental',
      selected.value.length
        ? selected.value
        : visible.value
            .filter((store) => store.enabled && store.authorized)
            .map((store) => store.id),
    )
  } finally {
    busy.value = false
  }
}

function toggleSelection(event: Event) {
  const checked = (event.target as HTMLInputElement).checked
  selected.value = checked ? visible.value.map((store) => store.id) : []
}

function latest(store: Store) {
  return store.jobs[0]
}

const refreshStores = () => workspace.refresh()
</script>

<template>
  <section class="panel">
    <div class="panel-heading">
      <div>
        <h2>
          我的店铺
          <span class="count-pill">{{ visible.length }}</span>
        </h2>
        <p>统一管理授权，按店铺独立同步商品与订单</p>
      </div>
      <button
        class="btn primary"
        @click="edit()"
      >
        <Plus :size="17" />
        添加店铺
      </button>
    </div>
    <div class="toolbar">
      <label class="search-input">
        <Search :size="17" />
        <input
          v-model="search"
          placeholder="搜索店铺名称"
          aria-label="搜索店铺"
        />
      </label>
      <div class="toolbar-actions">
        <span
          v-if="selected.length"
          class="muted"
        >
          已选 {{ selected.length }} 家
        </span>
        <button
          class="btn"
          :disabled="busy || !visible.length"
          @click="syncSelected"
        >
          <RefreshCw
            :size="15"
            :class="{ spin: busy }"
          />
          批量同步商品
        </button>
        <button
          class="icon-button"
          aria-label="刷新店铺"
          @click="refreshStores().catch((e) => notify(errorMessage(e)))"
        >
          <RefreshCw :size="16" />
        </button>
      </div>
    </div>
    <div
      v-if="visible.length"
      class="table-scroll"
    >
      <table>
        <thead>
          <tr>
            <th class="checkbox-cell">
              <input
                type="checkbox"
                aria-label="选择当前店铺"
                :checked="visible.length > 0 && visible.every((s) => selected.includes(s.id))"
                @change="toggleSelection"
              />
            </th>
            <th>店铺名称</th>
            <th>状态</th>
            <th>商品 / 订单</th>
            <th>最近同步</th>
            <th class="right">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="store in visible"
            :key="store.id"
          >
            <td>
              <input
                v-model="selected"
                type="checkbox"
                :value="store.id"
                :aria-label="`选择${store.name}`"
              />
            </td>
            <td>
              <div class="store-cell">
                <span class="store-logo">WB</span>
                <div>
                  <strong>{{ store.name }}</strong>
                  <small>
                    {{ store.domain }}
                    <span class="dot-separator">·</span>
                    ID {{ store.id }}
                  </small>
                </div>
              </div>
            </td>
            <td>
              <span :class="['badge', store.enabled ? 'success' : 'neutral']">
                <i />
                {{ store.enabled ? '已启用' : '已停用' }}
              </span>
              <small class="cell-sub">{{ store.authorized ? '已保存授权' : '待设置授权' }}</small>
            </td>
            <td>
              <span class="number">{{ store.product_count.toLocaleString() }}</span>
              <span class="muted">件 /</span>
              <span class="number">{{ store.order_count.toLocaleString() }}</span>
              <span class="muted">笔</span>
            </td>
            <td>
              <template v-if="latest(store)">
                <span :class="['badge', latest(store).status]">
                  {{ jobLabels[latest(store).status] }}
                </span>
                <small class="cell-sub">
                  {{ date(latest(store).finished_at || latest(store).created_at) }}
                </small>
              </template>
              <span
                v-else
                class="muted"
              >
                尚未同步
              </span>
            </td>
            <td>
              <div class="row-actions">
                <button
                  class="text-button"
                  :disabled="!store.enabled || !store.authorized"
                  @click="
                    syncStores('products', 'incremental', [store.id]).catch((e) =>
                      notify(e.message),
                    )
                  "
                >
                  同步商品
                </button>
                <button
                  class="text-button"
                  :disabled="!store.enabled || !store.authorized"
                  @click="syncStores('orders', 'full', [store.id]).catch((e) => notify(e.message))"
                >
                  同步订单
                </button>
                <button
                  class="icon-button"
                  :aria-label="`编辑${store.name}`"
                  @click="edit(store)"
                >
                  <Edit3 :size="15" />
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <EmptyState
      v-else
      :title="search ? '没有找到匹配的店铺' : '连接第一家店铺'"
      description="添加店铺授权后，即可同步商品与订单。"
    >
      <button
        v-if="!search"
        class="btn primary"
        @click="edit()"
      >
        <Plus :size="16" />
        添加店铺
      </button>
    </EmptyState>
    <div class="panel-footnote">
      <ShieldCheck :size="15" />
      店铺密钥加密保存，不会在列表中展示。更换密钥时，在编辑页面重新填写即可。
    </div>
  </section>
  <div class="info-strip">
    <span class="info-icon"><RefreshCw :size="18" /></span>
    <div>
      <strong>同步如何工作？</strong>
      <p>
        商品默认同步新增与更新内容；订单同步近 30 天 FBS
        数据和当前状态。同步期间可以继续浏览，进度会自动更新。
      </p>
    </div>
    <router-link to="/sync">
      查看同步记录
      <ArrowUpRight :size="16" />
    </router-link>
  </div>
  <StoreFormDrawer
    v-if="open"
    :store="editing"
    @close="open = false"
    @saved="onSaved"
  />
</template>
