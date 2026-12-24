import { computed } from 'vue'
import type { useOrderFilters } from './useOrderFilters'
import { statusLabels, supplierLabels } from '../utils/labels'
import {
  settlementStatusOptions,
  netAmountOptions,
  netSortOptions,
} from '../utils/orderFilterOptions'

export interface OrderFilterChip {
  key: string
  label: string
  clear: () => void
}

export function useOrderFilterChips(filters: ReturnType<typeof useOrderFilters>) {
  const finance = filters.settlement
  const chips = computed<OrderFilterChip[]>(() => {
    const result: OrderFilterChip[] = []
    const applied = finance.query.value
    if (filters.status.value)
      result.push({
        key: 'status',
        label: 'WB 状态：' + (statusLabels[filters.status.value] || filters.status.value),
        clear: () => {
          filters.status.value = ''
        },
      })
    if (filters.supplierStatus.value)
      result.push({
        key: 'supplier',
        label:
          '商家状态：' +
          (supplierLabels[filters.supplierStatus.value] || filters.supplierStatus.value),
        clear: () => {
          filters.supplierStatus.value = ''
        },
      })
    if (applied.settlement_status)
      result.push({
        key: 'settlement',
        label:
          '结算：' +
          (settlementStatusOptions.find((row) => row.value === applied.settlement_status)?.label ||
            applied.settlement_status),
        clear: () => {
          finance.settlementStatus.value = ''
        },
      })
    if (applied.net_filter) {
      const label =
        applied.net_filter === 'range'
          ? (applied.net_min ?? '不限') + ' — ' + (applied.net_max ?? '不限')
          : netAmountOptions.find((row) => row.value === applied.net_filter)?.label ||
            applied.net_filter
      result.push({
        key: 'amount',
        label: '扣费后金额：' + label + ' ' + finance.netCurrency.value,
        clear: () => {
          finance.netFilter.value = ''
        },
      })
    }
    if (finance.netCurrency.value !== 'CNY')
      result.push({
        key: 'currency',
        label: '币种：' + finance.netCurrency.value,
        clear: () => {
          finance.netCurrency.value = 'CNY'
        },
      })
    if (finance.netSort.value !== 'newest')
      result.push({
        key: 'sort',
        label:
          netSortOptions.find((row) => row.value === finance.netSort.value)?.label ||
          finance.netSort.value,
        clear: () => {
          finance.netSort.value = 'newest'
        },
      })
    return result
  })
  function clearAll() {
    filters.status.value = ''
    filters.supplierStatus.value = ''
    finance.reset()
  }
  return { chips, clearAll }
}
