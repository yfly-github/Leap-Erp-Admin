<script setup lang="ts">
import { computed, ref } from 'vue'
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'
import { calendarDays, dateKey, parseDateKey } from '../../../utils/dateRange'

const props = defineProps<{ start: string; end: string }>()
const emit = defineEmits<{ select: [value: string] }>()
const initial = props.end || props.start
const initialDate = initial ? parseDateKey(initial) : new Date()
const year = ref(initialDate.getFullYear())
const month = ref(initialDate.getMonth())
const hovered = ref('')
const days = computed(() => calendarDays(year.value, month.value))
const years = computed(() =>
  Array.from({ length: 21 }, (_, index) => new Date().getFullYear() - 15 + index),
)
const previewEnd = computed(
  () => props.end || (!props.end && hovered.value >= props.start ? hovered.value : ''),
)
const today = dateKey(new Date())

function moveMonth(offset: number) {
  const date = new Date(year.value, month.value + offset, 1)
  year.value = date.getFullYear()
  month.value = date.getMonth()
}
</script>

<template>
  <div class="range-calendar">
    <div class="range-calendar-heading">
      <button
        type="button"
        class="calendar-arrow"
        aria-label="上个月"
        @click="moveMonth(-1)"
      >
        <ChevronLeft :size="17" />
      </button>
      <div>
        <select
          v-model="year"
          aria-label="日历年份"
        >
          <option
            v-for="value in years"
            :key="value"
            :value="value"
          >
            {{ value }} 年
          </option>
        </select>
        <select
          v-model="month"
          aria-label="日历月份"
        >
          <option
            v-for="value in 12"
            :key="value"
            :value="value - 1"
          >
            {{ value }} 月
          </option>
        </select>
      </div>
      <button
        type="button"
        class="calendar-arrow"
        aria-label="下个月"
        @click="moveMonth(1)"
      >
        <ChevronRight :size="17" />
      </button>
    </div>
    <div class="range-weekdays">
      <span
        v-for="day in ['一', '二', '三', '四', '五', '六', '日']"
        :key="day"
      >
        {{ day }}
      </span>
    </div>
    <div
      class="range-days"
      @mouseleave="hovered = ''"
    >
      <button
        v-for="day in days"
        :key="day.key"
        type="button"
        :aria-label="day.key"
        :aria-pressed="day.key === start || day.key === end"
        :class="{
          adjacent: !day.inMonth,
          selected: day.key === start || day.key === end,
          between: start && previewEnd && day.key > start && day.key < previewEnd,
          'range-start': day.key === start,
          'range-end': day.key === previewEnd,
          today: day.key === today,
        }"
        @mouseenter="hovered = day.key"
        @click="emit('select', day.key)"
      >
        <span>{{ day.day }}</span>
      </button>
    </div>
  </div>
</template>
