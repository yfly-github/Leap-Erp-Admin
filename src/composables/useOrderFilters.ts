import { computed, ref } from 'vue'
import type { PageQuery } from '../types/wb'

function localDate(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}

function utcBoundary(value: string, nextDay = false) {
  if (!value) return undefined
  const [year, month, day] = value.split('-').map(Number)
  return new Date(year, month - 1, day + (nextDay ? 1 : 0)).toISOString()
}

export function useOrderFilters(defaultDays?: number) {
  const startDate = ref('')
  const endDate = ref('')
  const timeField = ref<'ordered_at' | 'signed_at'>('ordered_at')
  const status = ref('')
  const supplierStatus = ref('')

  function selectPeriod(days: number | null) {
    if (days === null) {
      startDate.value = ''
      endDate.value = ''
      return
    }

    const today = new Date()
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - days + 1)
    startDate.value = localDate(start)
    endDate.value = localDate(today)
  }

  if (defaultDays) selectPeriod(defaultDays)

  const query = computed<Partial<PageQuery>>(() => ({
    time_field: timeField.value,
    date_from: utcBoundary(startDate.value),
    date_to: utcBoundary(endDate.value, true),
    status: status.value,
    supplier_status: supplierStatus.value,
  }))

  return { startDate, endDate, timeField, status, supplierStatus, query, selectPeriod }
}
