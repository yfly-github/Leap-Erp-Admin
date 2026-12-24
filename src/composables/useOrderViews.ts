import { computed, type Ref } from 'vue'
import type { NetAmountFilter, SettlementStatusFilter } from '../types/settlement'

interface ViewFilters {
  status: Ref<string>
  supplierStatus: Ref<string>
  settlement: {
    settlementStatus: Ref<SettlementStatusFilter>
    netFilter: Ref<NetAmountFilter>
    netCurrency: Ref<string>
    netMinimum: Ref<string>
    netMaximum: Ref<string>
    netSort: Ref<string>
  }
}

export const orderViews = [
  { value: 'all', label: '全部订单' },
  { value: 'signed_pending', label: '已签收待结算' },
  { value: 'negative', label: '扣费后为负' },
  { value: 'incomplete', label: '明细待补齐' },
  { value: 'fees_only', label: '仅已记费用' },
] as const

export function useOrderViews(filters: ViewFilters) {
  const finance = filters.settlement
  const advancedCount = computed(
    () =>
      Number(Boolean(filters.supplierStatus.value)) +
      Number(finance.netCurrency.value !== 'CNY') +
      Number(finance.netSort.value !== 'newest'),
  )
  const view = computed({
    get() {
      if (
        filters.supplierStatus.value ||
        finance.netSort.value !== 'newest' ||
        finance.netMinimum.value ||
        finance.netMaximum.value
      )
        return 'custom'
      const status = filters.status.value
      const settlement = finance.settlementStatus.value
      const amount = finance.netFilter.value
      if (!status && !settlement && !amount) return 'all'
      if (status === 'sold' && settlement === 'pending' && !amount) return 'signed_pending'
      if (!status && settlement === 'calculated' && amount === 'negative') return 'negative'
      if (!status && settlement === 'incomplete' && !amount) return 'incomplete'
      if (!status && settlement === 'fees_only' && !amount) return 'fees_only'
      return 'custom'
    },
    set(value: string) {
      if (!orderViews.some((option) => option.value === value)) return
      filters.status.value = value === 'signed_pending' ? 'sold' : ''
      filters.supplierStatus.value = ''
      finance.netMinimum.value = ''
      finance.netMaximum.value = ''
      finance.netSort.value = 'newest'
      finance.netFilter.value = value === 'negative' ? 'negative' : ''
      finance.settlementStatus.value =
        value === 'signed_pending'
          ? 'pending'
          : value === 'negative'
            ? 'calculated'
            : value === 'incomplete'
              ? 'incomplete'
              : value === 'fees_only'
                ? 'fees_only'
                : ''
    },
  })
  return { view, advancedCount }
}
