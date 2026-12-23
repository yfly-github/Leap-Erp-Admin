<script setup lang="ts">
import { Inbox } from 'lucide-vue-next'

withDefaults(defineProps<{ title?: string; description?: string }>(), {
  title: '暂无数据',
  description: '同步店铺后，数据将在这里显示。',
})
</script>

<template>
  <div class="empty-state">
    <span><Inbox :size="30" /></span>
    <h3>{{ title }}</h3>
    <p>{{ description }}</p>
    <slot />
  </div>
</template>
