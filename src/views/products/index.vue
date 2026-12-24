<script setup lang="ts">
import { ref } from 'vue'
import { Package, RefreshCw, Search } from 'lucide-vue-next'
import { fetchProducts } from '../../api/wb'
import { usePagedList } from '../../composables/usePagedList'
import { useWorkspaceStore } from '../../stores/workspace'
import { useNotification, errorMessage } from '../../composables/useNotification'
import { useProductPriceFilter } from '../../composables/useProductPriceFilter'
import { formatDate } from '../../utils/format'
import type { Product, SyncMode } from '../../types/wb'
import EmptyState from '../../components/common/EmptyState.vue'
import Pagination from '../../components/common/Pagination.vue'
import ProductDetailDrawer from './components/ProductDetailDrawer.vue'
import ProductPriceFilter from './components/ProductPriceFilter.vue'
import ProductPriceCell from './components/ProductPriceCell.vue'
import ProductRatingCell from './components/ProductRatingCell.vue'
import ProductRatingFilter from './components/ProductRatingFilter.vue'
import ProductStatusFilter from './components/ProductStatusFilter.vue'
import ProductEditDrawer from './components/ProductEditDrawer.vue'
import ProductAvailabilityDrawer from './components/ProductAvailabilityDrawer.vue'

const workspace = useWorkspaceStore()
const priceFilter = useProductPriceFilter()
const { minimum, maximum, currency, basis, ratingMinimum, ratingMaximum, ratingStatus } =
  priceFilter
const { items, total, page, pageSize, search, status, loading, error, load } = usePagedList(
  fetchProducts,
  priceFilter.query,
  { initialStatus: 'active' },
)
const { notify } = useNotification()
const detail = ref<Product | null>(null)
const editing = ref<Product | null>(null)
const managing = ref<Product | null>(null)

function editProduct(product: Product) {
  detail.value = null
  editing.value = product
}

function manageProduct(product: Product) {
  detail.value = null
  managing.value = product
}
const syncBusy = ref(false)

async function synchronize(mode: SyncMode) {
  syncBusy.value = true
  try {
    notify(await workspace.synchronize('products', mode))
  } catch (cause) {
    notify(errorMessage(cause))
  } finally {
    syncBusy.value = false
  }
}
</script>

<template>
  <section class="panel">
    <div class="panel-heading">
      <div>
        <h2>
          商品列表
          <span class="count-pill">{{ total.toLocaleString() }}</span>
        </h2>
        <p>在线产品指非回收站商品；实际可售状态以库存和平台审核为准</p>
      </div>
      <div class="toolbar-actions">
        <button
          class="btn"
          :disabled="syncBusy"
          @click="synchronize('full')"
        >
          全量同步
        </button>
        <button
          class="btn primary"
          :disabled="syncBusy"
          @click="synchronize('incremental')"
        >
          <RefreshCw
            :size="16"
            :class="{ spin: syncBusy }"
          />
          增量同步商品
        </button>
      </div>
    </div>
    <div class="toolbar">
      <label class="search-input">
        <Search :size="17" />
        <input
          v-model="search"
          aria-label="搜索商品"
          placeholder="搜索商品名称、商家编码或 WB 编号"
        />
      </label>
      <div class="toolbar-actions">
        <ProductStatusFilter v-model="status" />
        <button
          class="icon-button"
          aria-label="刷新商品"
          :disabled="loading"
          @click="load"
        >
          <RefreshCw
            :size="16"
            :class="{ spin: loading }"
          />
        </button>
      </div>
    </div>
    <ProductPriceFilter
      v-model:minimum="minimum"
      v-model:maximum="maximum"
      v-model:currency="currency"
      v-model:basis="basis"
      @apply="priceFilter.apply"
      @reset="priceFilter.reset"
    />
    <ProductRatingFilter
      v-model:minimum="ratingMinimum"
      v-model:maximum="ratingMaximum"
      v-model:status="ratingStatus"
      @apply="priceFilter.apply"
      @reset="priceFilter.reset"
    />
    <div
      v-if="error"
      class="error-banner"
      role="alert"
    >
      {{ error }}
    </div>
    <div
      v-if="loading"
      class="loading-line"
      role="status"
    >
      正在读取商品…
    </div>
    <div
      v-if="items.length"
      class="table-scroll"
    >
      <table>
        <thead>
          <tr>
            <th>商品信息</th>
            <th>所属店铺</th>
            <th>商品价格</th>
            <th>评分 / 评价数</th>
            <th>刊登 / 更新时间</th>
            <th>品牌 / 类目</th>
            <th>商品状态</th>
            <th>规格数</th>
            <th class="right">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="product in items"
            :key="`${product.store_id}:${product.nmID}`"
          >
            <td>
              <div class="product-cell">
                <img
                  v-if="product.photos?.[0]?.big"
                  :src="product.photos[0].big"
                  alt=""
                  loading="lazy"
                  referrerpolicy="no-referrer"
                />
                <span
                  v-else
                  class="photo-placeholder"
                >
                  <Package :size="22" />
                </span>
                <div>
                  <button
                    class="product-title"
                    @click="detail = product"
                  >
                    {{ product.title || product.vendorCode || '未命名商品' }}
                  </button>
                  <small>{{ product.vendorCode || '无商家编码' }}</small>
                  <small class="muted">WB {{ product.nmID }}</small>
                </div>
              </div>
            </td>
            <td>
              <span class="store-chip">{{ workspace.storeName(product.store_id) }}</span>
            </td>
            <td><ProductPriceCell :pricing="product.pricing" /></td>
            <td><ProductRatingCell :rating="product.rating" /></td>
            <td class="date-cell">
              刊登 {{ formatDate(product.createdAt) }}
              <small class="cell-sub">更新 {{ formatDate(product.updatedAt) }}</small>
            </td>
            <td>
              {{ product.brand || '—' }}
              <small class="cell-sub">{{ product.subjectName || '—' }}</small>
            </td>
            <td>
              <span :class="['badge', product.card_status === 'trash' ? 'failed' : 'success']">
                {{ product.card_status === 'trash' ? '回收站' : '正常商品' }}
              </span>
            </td>
            <td>{{ product.sizes?.length || 0 }} 个</td>
            <td class="right">
              <div class="product-row-actions">
                <button
                  class="text-button"
                  @click="detail = product"
                >
                  查看详情
                </button>
                <button
                  class="text-button"
                  @click="editProduct(product)"
                >
                  编辑商品
                </button>
                <button
                  class="text-button"
                  @click="manageProduct(product)"
                >
                  {{ product.card_status === 'trash' ? '恢复 / 上下架' : '上下架' }}
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <EmptyState
      v-else-if="!loading && !error"
      :title="
        status === 'trash'
          ? '没有匹配的回收站商品'
          : status === 'active'
            ? '没有匹配的在线产品'
            : '没有匹配的商品'
      "
      description="可调整店铺、价格、评分条件，或切换商品状态。"
    />
    <Pagination
      v-model:page="page"
      v-model:size="pageSize"
      :total="total"
      adjustable
    />
  </section>
  <ProductDetailDrawer
    v-if="detail"
    :product="detail"
    @edit="editProduct(detail)"
    @availability="manageProduct(detail)"
    @close="detail = null"
  />
  <ProductEditDrawer
    v-if="editing"
    :key="`edit:${editing.store_id}:${editing.nmID}`"
    :product="editing"
    @close="editing = null"
  />
  <ProductAvailabilityDrawer
    v-if="managing"
    :key="`availability:${managing.store_id}:${managing.nmID}`"
    :product="managing"
    @close="managing = null"
  />
</template>
