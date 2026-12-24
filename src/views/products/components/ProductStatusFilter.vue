<script setup lang="ts">
const status = defineModel<string>({ required: true })
const options = [
  { value: 'active', label: '在线产品' },
  { value: 'trash', label: '回收站' },
  { value: '', label: '全部商品' },
] as const
</script>

<template>
  <div
    class="product-status-filter"
    role="group"
    aria-label="商品状态筛选"
  >
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      :class="{ active: status === option.value }"
      :aria-pressed="status === option.value"
      @click="status = option.value"
    >
      {{ option.label }}
    </button>
  </div>
</template>
