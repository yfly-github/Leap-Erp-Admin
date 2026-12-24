<script setup lang="ts">
import { computed } from 'vue'
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'

const props = withDefaults(
  defineProps<{
    total: number
    page: number
    size?: number
    adjustable?: boolean
    unit?: string
    sizeUnit?: string
  }>(),
  { size: 20, adjustable: false, unit: '条记录', sizeUnit: '条' },
)
const emit = defineEmits<{
  'update:page': [value: number]
  'update:size': [value: number]
}>()
const sizeOptions = [10, 20, 50, 100]
const totalPages = computed(() => Math.max(1, Math.ceil(props.total / props.size)))

function changeSize(event: Event) {
  const value = Number((event.target as HTMLSelectElement).value)
  if (sizeOptions.includes(value)) emit('update:size', value)
}
</script>

<template>
  <div class="pagination">
    <span>共 {{ total.toLocaleString() }} {{ unit }}</span>
    <div>
      <label
        v-if="adjustable"
        class="pagination-size"
      >
        <span>每页</span>
        <select
          :value="size"
          aria-label="每页条数"
          @change="changeSize"
        >
          <option
            v-for="option in sizeOptions"
            :key="option"
            :value="option"
          >
            {{ option }} {{ sizeUnit }}
          </option>
        </select>
      </label>
      <button
        type="button"
        class="icon-button"
        aria-label="上一页"
        :disabled="page <= 1"
        @click="$emit('update:page', page - 1)"
      >
        <ChevronLeft :size="16" />
      </button>
      <span>第 {{ page }} / {{ totalPages }} 页</span>
      <button
        type="button"
        class="icon-button"
        aria-label="下一页"
        :disabled="page >= totalPages"
        @click="$emit('update:page', page + 1)"
      >
        <ChevronRight :size="16" />
      </button>
    </div>
  </div>
</template>
