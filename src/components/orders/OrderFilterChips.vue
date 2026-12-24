<script setup lang="ts">
import { X } from 'lucide-vue-next'
import type { OrderFilterChip } from '../../composables/useOrderFilterChips'
defineProps<{ chips: OrderFilterChip[] }>()
defineEmits<{ clear: [] }>()
</script>

<template>
  <div
    v-if="chips.length"
    class="order-filter-chips"
    role="group"
    aria-label="已应用筛选"
  >
    <span class="order-filter-chips-label">已应用</span>
    <button
      v-for="chip in chips"
      :key="chip.key"
      type="button"
      class="order-filter-chip"
      :aria-label="'移除筛选：' + chip.label"
      @click="chip.clear"
    >
      <span>{{ chip.label }}</span>
      <X
        :size="12"
        aria-hidden="true"
      />
    </button>
    <button
      type="button"
      class="order-filter-clear"
      @click="$emit('clear')"
    >
      清除条件
    </button>
  </div>
</template>
