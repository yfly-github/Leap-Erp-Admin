<script setup lang="ts">
const minimum = defineModel<string>('minimum', { required: true })
const maximum = defineModel<string>('maximum', { required: true })
const status = defineModel<'all' | 'rated' | 'unrated'>('status', { required: true })
const emit = defineEmits<{ apply: []; reset: [] }>()

function preset(min: string, max: string) {
  minimum.value = min
  maximum.value = max
  status.value = 'rated'
  emit('apply')
}
</script>

<template>
  <form
    class="product-price-filters rating-filter"
    @submit.prevent="emit('apply')"
  >
    <span class="filter-label">商品评分</span>
    <select
      v-model="status"
      aria-label="评分状态"
    >
      <option value="all">全部评分状态</option>
      <option value="rated">已有评分</option>
      <option value="unrated">暂无评分</option>
    </select>
    <input
      v-model="minimum"
      type="number"
      min="0"
      max="5"
      step="0.1"
      placeholder="最低评分"
      aria-label="最低评分"
    />
    <span class="muted">—</span>
    <input
      v-model="maximum"
      type="number"
      min="0"
      max="5"
      step="0.1"
      placeholder="最高评分"
      aria-label="最高评分"
    />
    <button
      type="button"
      class="rating-preset"
      @click="preset('4.5', '')"
    >
      4.5 分以上
    </button>
    <button
      type="button"
      class="rating-preset"
      @click="preset('', '3')"
    >
      3 分及以下
    </button>
    <button
      type="submit"
      class="btn"
    >
      应用评分筛选
    </button>
  </form>
</template>
