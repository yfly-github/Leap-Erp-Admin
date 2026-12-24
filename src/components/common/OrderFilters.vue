<script setup lang="ts">
import { ref, useId } from 'vue'
import { ChevronDown, RotateCcw, SlidersHorizontal } from 'lucide-vue-next'
import DateRangePicker from './date-range/DateRangePicker.vue'
import HelpTooltip from './HelpTooltip.vue'
import { statusDescriptions, statusLabels, supplierLabels } from '../../utils/labels'

withDefaults(
  defineProps<{
    advancedCount?: number
    compact?: boolean
    filterCount?: number
    resetTitle?: string
  }>(),
  {
    compact: false,
    resetTitle: '清空订单筛选',
  },
)
const emit = defineEmits<{ reset: [] }>()
const expanded = ref(false)
const filtersExpanded = ref(false)
const statusId = useId()
const startDate = defineModel<string>('startDate', { required: true })
const endDate = defineModel<string>('endDate', { required: true })
const status = defineModel<string>('status', { required: true })
const supplierStatus = defineModel<string>('supplierStatus', { required: true })
const timeField = defineModel<'ordered_at' | 'signed_at'>('timeField', { default: 'ordered_at' })

function reset() {
  expanded.value = false
  filtersExpanded.value = false
  emit('reset')
}
</script>

<template>
  <div :class="['order-filter-panel', { 'compact-filters': compact }]">
    <div class="order-filter-topline">
      <slot name="search" />
      <div class="order-filter-dates">
        <div
          v-if="compact"
          class="order-time-toggle"
          role="group"
          aria-label="统计时间口径"
        >
          <button
            type="button"
            :class="{ active: timeField === 'ordered_at' }"
            :aria-pressed="timeField === 'ordered_at'"
            @click="timeField = 'ordered_at'"
          >
            下单时间
          </button>
          <button
            type="button"
            :class="{ active: timeField === 'signed_at' }"
            :aria-pressed="timeField === 'signed_at'"
            @click="timeField = 'signed_at'"
          >
            签收时间
          </button>
        </div>
        <select
          v-else
          v-model="timeField"
          aria-label="时间类型"
          class="order-time-select"
        >
          <option value="ordered_at">下单时间</option>
          <option value="signed_at">签收时间</option>
        </select>
        <DateRangePicker
          v-model:start="startDate"
          v-model:end="endDate"
        />
      </div>
      <div class="order-filter-actions">
        <button
          v-if="compact"
          type="button"
          :class="['btn order-filter-expand', { active: filterCount }]"
          :aria-expanded="filtersExpanded"
          @click="filtersExpanded = !filtersExpanded"
        >
          <SlidersHorizontal :size="14" />
          筛选条件
          <span
            v-if="filterCount"
            class="order-active-count"
          >
            {{ filterCount }}
          </span>
          <ChevronDown
            :size="13"
            :class="{ rotated: filtersExpanded }"
          />
        </button>
        <button
          type="button"
          class="btn order-filter-reset"
          aria-label="重置订单筛选"
          :title="resetTitle"
          @click="reset"
        >
          <RotateCcw :size="14" />
          重置
        </button>
        <slot name="actions" />
      </div>
    </div>
    <div
      v-if="!compact || filtersExpanded"
      class="order-filter-grid order-filter-primary"
    >
      <slot name="views" />
      <div class="order-filter-field">
        <div class="order-filter-label">
          <label :for="statusId">WB 订单状态</label>
          <HelpTooltip
            v-if="statusDescriptions[status]"
            :text="statusDescriptions[status]"
            label="所选 WB 状态说明"
          />
        </div>
        <select
          :id="statusId"
          v-model="status"
          :title="statusDescriptions[status]"
          aria-label="WB 订单状态"
        >
          <option value="">全部 WB 状态</option>
          <option
            v-for="(label, key) in statusLabels"
            :key="key"
            :value="key"
          >
            {{ label }}
          </option>
        </select>
      </div>
      <slot />
      <button
        v-if="!compact"
        type="button"
        :class="['btn order-more-toggle', { active: expanded || advancedCount }]"
        :aria-expanded="expanded"
        @click="expanded = !expanded"
      >
        <SlidersHorizontal :size="14" />
        更多筛选
        <span
          v-if="advancedCount"
          class="order-active-count"
        >
          {{ advancedCount }}
        </span>
        <ChevronDown
          :size="13"
          :class="{ rotated: expanded }"
        />
      </button>
    </div>
    <div
      v-if="compact ? filtersExpanded : expanded"
      class="order-filter-advanced"
    >
      <label class="order-filter-field">
        <span>商家订单状态</span>
        <select
          v-model="supplierStatus"
          aria-label="商家订单状态"
        >
          <option value="">全部商家状态</option>
          <option
            v-for="(label, key) in supplierLabels"
            :key="key"
            :value="key"
          >
            {{ label }}
          </option>
        </select>
      </label>
      <slot name="advanced" />
    </div>
    <p
      v-if="!compact && advancedCount && !expanded"
      class="order-hidden-filter-note"
    >
      已应用 {{ advancedCount }} 项更多筛选，展开可查看或修改。
    </p>
    <slot name="summary" />
  </div>
</template>
