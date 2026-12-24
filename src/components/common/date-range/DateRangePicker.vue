<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { CalendarDays, ChevronDown } from 'lucide-vue-next'
import { presetRange, type PresetKey } from '../../../utils/dateRange'
import DateRangeCalendar from './DateRangeCalendar.vue'

const props = withDefaults(
  defineProps<{
    presetKeys?: PresetKey[]
    emptyLabel?: string
    stacked?: boolean
  }>(),
  { emptyLabel: '自定义日期', stacked: false },
)
const start = defineModel<string>('start', { required: true })
const end = defineModel<string>('end', { required: true })
const root = ref<HTMLElement | null>(null)
const trigger = ref<HTMLButtonElement | null>(null)
const popup = ref<HTMLElement | null>(null)
const opened = ref(false)
const draftStart = ref('')
const draftEnd = ref('')
const presets: { key: PresetKey; label: string }[] = [
  { key: 'today', label: '今天' },
  { key: 'yesterday', label: '昨天' },
  { key: '7days', label: '近 7 天' },
  { key: '30days', label: '近 30 天' },
  { key: 'month', label: '本月' },
  { key: '3months', label: '近 3 个月' },
  { key: 'all', label: '全部' },
]
const visiblePresets = computed(() =>
  props.presetKeys ? presets.filter((item) => props.presetKeys!.includes(item.key)) : presets,
)
const selectedPreset = computed(
  () =>
    presets.find(({ key }) => {
      const range = presetRange(key)
      return range[0] === start.value && range[1] === end.value
    })?.key,
)
const summary = computed(() =>
  start.value && end.value
    ? `${start.value.replaceAll('-', '/')} — ${end.value.replaceAll('-', '/')}`
    : props.emptyLabel,
)

function choosePreset(key: PresetKey) {
  const range = presetRange(key)
  start.value = range[0]
  end.value = range[1]
  opened.value = false
}

async function open() {
  draftStart.value = start.value
  draftEnd.value = end.value
  opened.value = !opened.value
  if (opened.value) {
    await nextTick()
    popup.value?.querySelector<HTMLButtonElement>('button')?.focus()
  }
}

function selectDay(key: string) {
  if (!draftStart.value || draftEnd.value || key < draftStart.value) {
    draftStart.value = key
    draftEnd.value = ''
  } else {
    draftEnd.value = key
  }
}

function apply() {
  if (!draftStart.value || !draftEnd.value) return
  start.value = draftStart.value
  end.value = draftEnd.value
  close()
}

function close() {
  opened.value = false
  trigger.value?.focus()
}

function outside(event: MouseEvent) {
  if (opened.value && !root.value?.contains(event.target as Node)) opened.value = false
}

function keyboard(event: KeyboardEvent) {
  if (opened.value && event.key === 'Escape') close()
}

onMounted(() => {
  document.addEventListener('mousedown', outside)
  document.addEventListener('keydown', keyboard)
})
onUnmounted(() => {
  document.removeEventListener('mousedown', outside)
  document.removeEventListener('keydown', keyboard)
})
</script>

<template>
  <div
    ref="root"
    :class="['date-range-control', { 'date-range-stacked': stacked }]"
  >
    <div
      v-if="$slots.prefix"
      class="date-range-prefix"
    >
      <slot name="prefix" />
    </div>
    <div
      class="date-preset-group"
      role="group"
      aria-label="快捷时间范围"
    >
      <button
        v-for="preset in visiblePresets"
        :key="preset.key"
        type="button"
        :class="{ active: selectedPreset === preset.key }"
        :aria-pressed="selectedPreset === preset.key"
        @click="choosePreset(preset.key)"
      >
        {{ preset.label }}
      </button>
    </div>
    <button
      ref="trigger"
      type="button"
      :class="['date-custom-trigger', { active: opened || !selectedPreset }]"
      aria-haspopup="dialog"
      :aria-expanded="opened"
      @click="open"
    >
      <CalendarDays :size="15" />
      <span>{{ summary }}</span>
      <ChevronDown :size="13" />
    </button>
    <div
      v-if="opened"
      ref="popup"
      class="date-range-popover"
      role="dialog"
      aria-label="自定义时间范围"
    >
      <div class="date-popover-title">
        <strong>自定义时间范围</strong>
        <span>{{ !draftStart || draftEnd ? '选择开始日期' : '选择结束日期' }}</span>
      </div>
      <DateRangeCalendar
        :start="draftStart"
        :end="draftEnd"
        @select="selectDay"
      />
      <div class="date-draft-summary">
        <span :class="{ chosen: draftStart }">{{ draftStart || '开始日期' }}</span>
        <span>—</span>
        <span :class="{ chosen: draftEnd }">{{ draftEnd || '结束日期' }}</span>
      </div>
      <div class="date-popover-actions">
        <button
          type="button"
          class="btn"
          @click="close"
        >
          取消
        </button>
        <button
          type="button"
          class="btn primary"
          :disabled="!draftStart || !draftEnd"
          @click="apply"
        >
          应用范围
        </button>
      </div>
    </div>
  </div>
</template>
