<script setup lang="ts">
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'

withDefaults(defineProps<{ total: number; page: number; size?: number }>(), { size: 20 })
defineEmits<{ 'update:page': [value: number] }>()
</script>

<template>
  <div class="pagination">
    <span>共 {{ total.toLocaleString() }} 条记录</span>
    <div>
      <button
        class="icon-button"
        aria-label="上一页"
        :disabled="page <= 1"
        @click="$emit('update:page', page - 1)"
      >
        <ChevronLeft :size="16" />
      </button>
      <span>第 {{ page }} / {{ Math.max(1, Math.ceil(total / size)) }} 页</span>
      <button
        class="icon-button"
        aria-label="下一页"
        :disabled="page * size >= total"
        @click="$emit('update:page', page + 1)"
      >
        <ChevronRight :size="16" />
      </button>
    </div>
  </div>
</template>
