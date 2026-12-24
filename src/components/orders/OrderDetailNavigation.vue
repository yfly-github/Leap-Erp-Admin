<script setup lang="ts">
import { ArrowLeft } from 'lucide-vue-next'
import type { OrderDetailSection } from '../../types/orderDetail'

defineProps<{ section: OrderDetailSection }>()
defineEmits<{ navigate: [section: OrderDetailSection] }>()
const sections: { key: OrderDetailSection; label: string }[] = [
  { key: 'overview', label: '订单详情' },
  { key: 'history', label: '状态记录' },
  { key: 'expenses', label: '费用明细' },
  { key: 'settlement', label: '扣费后金额' },
]
</script>

<template>
  <nav
    class="order-detail-navigation"
    aria-label="订单详情导航"
  >
    <button
      v-if="section !== 'overview'"
      type="button"
      class="order-detail-back"
      @click="$emit('navigate', 'overview')"
    >
      <ArrowLeft :size="14" />
      返回订单详情
    </button>
    <div class="order-detail-sections">
      <button
        v-for="item in sections"
        :key="item.key"
        type="button"
        :class="{ active: section === item.key }"
        :aria-current="section === item.key ? 'page' : undefined"
        @click="$emit('navigate', item.key)"
      >
        {{ item.label }}
      </button>
    </div>
  </nav>
</template>
