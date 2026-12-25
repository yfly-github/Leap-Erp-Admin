<script setup lang="ts">
import { computed } from 'vue'
import HelpTooltip from '../../../components/common/HelpTooltip.vue'
import DateRangePicker from '../../../components/common/date-range/DateRangePicker.vue'
import type { PageQuery } from '../../../types/wb'
import { inheritedOrderFilters } from '../../../utils/reconciliationScope'

const props = defineProps<{ query: Partial<PageQuery> }>()
const start = defineModel<string>('start', { required: true })
const end = defineModel<string>('end', { required: true })
const timeField = defineModel<'ordered_at' | 'signed_at'>('timeField', { required: true })
const filters = computed(() => inheritedOrderFilters(props.query))
</script>

<template>
  <section
    class="recon-shared-period"
    aria-label="与首页共用的核算时间"
  >
    <div class="recon-shared-heading">
      <span>核算时间</span>
      <small>与首页共用</small>
      <HelpTooltip
        text="共用首页的下单/签收时间与日期范围。修改后首页、订单核算和明细同步更新。所选订单的跨月记账记录仍保留；WB 账户余额为当前余额，不按订单日期截取。"
      />
    </div>
    <DateRangePicker
      v-model:start="start"
      v-model:end="end"
      stacked
      empty-label="全部时间"
    >
      <template #prefix>
        <select
          v-model="timeField"
          aria-label="共用时间口径"
        >
          <option value="ordered_at">下单时间</option>
          <option value="signed_at">签收时间</option>
        </select>
      </template>
    </DateRangePicker>
    <p v-if="filters.length">
      <span
        v-for="filter in filters"
        :key="filter"
      >
        {{ filter }}
      </span>
    </p>
  </section>
</template>

<style scoped>
.recon-shared-period {
  padding: 0 0 18px;
  margin-bottom: 18px;
  border-bottom: 1px solid #edf1f6;
  color: #667c9c;
  font-size: 12px;
}
.recon-shared-heading,
.recon-shared-period p {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.recon-shared-heading {
  margin-bottom: 10px;
  font-weight: 500;
}
.recon-shared-heading small {
  margin-left: auto;
  color: #91a0b5;
  font-size: 10px;
  font-weight: 400;
}
.recon-shared-period select {
  width: 100%;
  height: 36px;
  padding: 0 28px 0 10px;
  color: #526b8c;
  font-size: 12px;
  border-color: #dfe6ef;
  background-color: #fff;
}
.recon-shared-period p {
  margin: 10px 0 0;
}
.recon-shared-period p > span {
  padding: 3px 7px;
  border-radius: 4px;
  background: #f1f5fa;
  color: #7a8da9;
  font-size: 10px;
}
</style>
