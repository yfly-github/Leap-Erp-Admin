<script setup lang="ts">
import { orderViews } from '../../composables/useOrderViews'
const view = defineModel<string>({ required: true })
</script>

<template>
  <label class="order-filter-field">
    <span>常用视图</span>
    <select
      v-model="view"
      aria-label="订单常用视图"
      title="保留当前店铺、搜索、日期和币种"
    >
      <option
        v-for="option in orderViews"
        :key="option.value"
        :value="option.value"
      >
        {{ option.label }}
      </option>
      <option
        v-if="view === 'custom'"
        value="custom"
        disabled
      >
        自定义筛选
      </option>
    </select>
  </label>
</template>
