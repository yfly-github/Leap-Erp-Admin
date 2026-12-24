<script setup lang="ts">
import { ref, watch } from 'vue'
import { Package } from 'lucide-vue-next'
const props = defineProps<{ src?: string | null; title?: string | null }>()
const failed = ref(false)
watch(
  () => props.src,
  () => {
    failed.value = false
  },
)
</script>
<template>
  <span class="product-thumbnail">
    <img
      v-if="src && !failed"
      :src="src"
      :alt="title || '商品图片'"
      loading="lazy"
      @error="failed = true"
    />
    <Package
      v-else
      :size="20"
      aria-label="暂无商品图片"
    />
  </span>
</template>
<style scoped>
.product-thumbnail {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 56px;
  overflow: hidden;
  border: 1px solid #e8edf5;
  border-radius: 6px;
  color: #95a4bb;
  background: #f7f9fc;
}
.product-thumbnail img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  background: #fff;
}
</style>
