<script setup lang="ts">
import { Star } from 'lucide-vue-next'
import type { ProductRating } from '../../../types/wb'
defineProps<{ rating?: ProductRating | null }>()
</script>

<template>
  <div class="product-rating-cell">
    <span
      v-if="rating?.score != null"
      class="product-score"
    >
      <Star
        :size="13"
        fill="currentColor"
      />
      {{ Number(rating.score).toFixed(1) }}
      <small>/ 5</small>
    </span>
    <span
      v-else
      class="muted"
    >
      {{ rating ? '暂无评分' : '未获取评分' }}
    </span>
    <small
      v-if="rating?.feedback_count != null"
      class="cell-sub"
      :title="`WB 评分报表 ${rating.period_start} 至 ${rating.period_end}`"
    >
      {{ rating.feedback_count }} 条评价 · 报表口径
    </small>
  </div>
</template>
