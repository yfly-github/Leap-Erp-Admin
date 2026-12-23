<script setup lang="ts">
const minimum = defineModel<string>('minimum', { required: true })
const maximum = defineModel<string>('maximum', { required: true })
const currency = defineModel<string>('currency', { required: true })
const basis = defineModel<'seller' | 'retail' | 'club'>('basis', { required: true })
defineEmits<{ apply: []; reset: [] }>()
</script>

<template>
  <form
    class="product-price-filters"
    @submit.prevent="$emit('apply')"
  >
    <span class="filter-label">价格筛选</span>
    <select
      v-model="basis"
      aria-label="商品价格口径"
    >
      <option value="seller">WB 售价（商家折后）</option>
      <option value="retail">零售价</option>
      <option value="club">Club 价</option>
    </select>
    <select
      v-model="currency"
      aria-label="价格币种"
    >
      <option value="">选择币种</option>
      <option value="CNY">人民币 CNY</option>
      <option value="RUB">卢布 RUB</option>
      <option value="USD">美元 USD</option>
      <option value="KZT">坚戈 KZT</option>
    </select>
    <input
      v-model="minimum"
      type="number"
      min="0"
      step="0.01"
      placeholder="最低价"
      aria-label="最低价格"
    />
    <span class="muted">—</span>
    <input
      v-model="maximum"
      type="number"
      min="0"
      step="0.01"
      placeholder="最高价"
      aria-label="最高价格"
    />
    <button
      class="btn primary"
      type="submit"
    >
      筛选
    </button>
    <button
      class="text-button"
      type="button"
      @click="$emit('reset')"
    >
      重置
    </button>
    <small>任一规格符合区间即显示</small>
  </form>
</template>
