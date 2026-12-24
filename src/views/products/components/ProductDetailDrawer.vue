<script setup lang="ts">
import type { Product } from '../../../types/wb'
import { useWorkspaceStore } from '../../../stores/workspace'
import DetailDrawer from '../../../components/common/DetailDrawer.vue'
import ProductMediaGallery from './ProductMediaGallery.vue'
import ProductRatingCell from './ProductRatingCell.vue'
import { formatDate } from '../../../utils/format'
import { formatDecimalAmount } from '../../../utils/finance'

defineProps<{ product: Product }>()
defineEmits<{ close: []; edit: []; availability: [] }>()
const workspace = useWorkspaceStore()
</script>

<template>
  <DetailDrawer
    title="商品详情"
    @close="$emit('close')"
  >
    <div class="product-detail-actions">
      <button
        class="btn primary"
        @click="$emit('edit')"
      >
        编辑商品
      </button>
      <button
        class="btn"
        @click="$emit('availability')"
      >
        上下架 / 恢复商品
      </button>
    </div>
    <div class="detail-product">
      <ProductMediaGallery :product="product" />
      <span class="pill">{{ workspace.storeName(product.store_id) }}</span>
      <h2>{{ product.title }}</h2>
      <p class="muted">WB {{ product.nmID }} · {{ product.vendorCode }}</p>
    </div>
    <dl class="detail-grid">
      <dt>评分 / 评价数</dt>
      <dd><ProductRatingCell :rating="product.rating" /></dd>
      <dt>刊登时间</dt>
      <dd>{{ formatDate(product.createdAt) }}</dd>
      <dt>更新时间</dt>
      <dd>{{ formatDate(product.updatedAt) }}</dd>
      <dt>商品状态</dt>
      <dd>{{ product.card_status === 'trash' ? '回收站商品' : '正常商品' }}</dd>
      <dt>品牌</dt>
      <dd>{{ product.brand || '—' }}</dd>
      <dt>类目</dt>
      <dd>{{ product.subjectName || '—' }}</dd>
      <dt>包装尺寸</dt>
      <dd>
        {{ product.dimensions?.length || '—' }} × {{ product.dimensions?.width || '—' }} ×
        {{ product.dimensions?.height || '—' }} cm
      </dd>
      <dt>包装重量</dt>
      <dd>{{ product.dimensions?.weightBrutto ?? '—' }} kg</dd>
    </dl>
    <h3 class="detail-section-title">规格价格</h3>
    <div
      v-for="size in product.pricing?.sizes || []"
      :key="size.sizeID"
      class="spec-card"
    >
      <strong>{{ size.techSizeName || '均码' }}</strong>
      <p>零售价 {{ formatDecimalAmount(String(size.price), product.pricing!.currency) }}</p>
      <p>
        商家折后价
        {{ formatDecimalAmount(String(size.discountedPrice), product.pricing!.currency) }}
      </p>
      <p v-if="size.clubDiscountedPrice != null">
        Club 价
        {{ formatDecimalAmount(String(size.clubDiscountedPrice), product.pricing!.currency) }}
      </p>
    </div>
    <p
      v-if="!product.pricing"
      class="field-help"
    >
      尚未同步到此商品价格，可重新同步商品获取。
    </p>
    <h3 class="detail-section-title">规格与条码</h3>
    <div
      v-for="size in product.sizes"
      :key="size.chrtID"
      class="spec-card"
    >
      <strong>{{ size.techSize || '均码' }}</strong>
      <span class="muted">规格 ID {{ size.chrtID }}</span>
      <p>{{ size.skus?.join(' / ') || '暂无条码' }}</p>
    </div>
    <h3 class="detail-section-title">商品描述</h3>
    <p class="description">{{ product.description || '暂无描述' }}</p>
  </DetailDrawer>
</template>
