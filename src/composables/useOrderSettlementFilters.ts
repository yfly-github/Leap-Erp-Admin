import { computed, ref, watch } from 'vue'
import type { PageQuery } from '../types/wb'
import type { NetAmountFilter, NetAmountSort, SettlementStatusFilter } from '../types/settlement'
import { netAmountRange } from '../utils/netAmountFilter'
import { useNotification } from './useNotification'

export function useOrderSettlementFilters() {
  const settlementStatus = ref<SettlementStatusFilter>('')
  const netFilter = ref<NetAmountFilter>('')
  const netCurrency = ref('CNY')
  const netMinimum = ref('')
  const netMaximum = ref('')
  const netSort = ref<NetAmountSort>('newest')
  const appliedFilter = ref<NetAmountFilter>('')
  const appliedRange = ref<{ net_min?: string; net_max?: string }>({})
  const { notify } = useNotification()

  function clearAmount() {
    netFilter.value = ''
    appliedFilter.value = ''
    appliedRange.value = {}
    netMinimum.value = ''
    netMaximum.value = ''
  }

  function requireCalculated() {
    if (settlementStatus.value !== 'calculated' && settlementStatus.value !== 'fees_only') {
      settlementStatus.value = 'calculated'
    }
  }

  watch(netFilter, (value) => {
    appliedRange.value = {}
    appliedFilter.value = value === 'range' ? '' : value
    if (value && value !== 'range') requireCalculated()
  })

  watch(settlementStatus, (value) => {
    if (['pending', 'incomplete', 'syncing'].includes(value)) {
      clearAmount()
      netSort.value = 'newest'
    }
  })

  function applyRange() {
    try {
      const range = netAmountRange(netMinimum.value, netMaximum.value)
      appliedRange.value = range
      appliedFilter.value = 'range'
      requireCalculated()
    } catch (cause) {
      notify(cause instanceof Error ? cause.message : '金额区间不正确')
    }
  }

  function reset() {
    settlementStatus.value = ''
    clearAmount()
    netCurrency.value = 'CNY'
    netSort.value = 'newest'
  }

  const rangeApplied = computed(() => {
    if (appliedFilter.value !== 'range') return false
    try {
      const range = netAmountRange(netMinimum.value, netMaximum.value)
      return (
        range.net_min === appliedRange.value.net_min && range.net_max === appliedRange.value.net_max
      )
    } catch {
      return false
    }
  })

  const query = computed<Partial<PageQuery>>(() => ({
    settlement_status: settlementStatus.value,
    net_filter: appliedFilter.value,
    net_currency: netCurrency.value,
    net_sort: netSort.value,
    ...(appliedFilter.value === 'range' ? appliedRange.value : {}),
  }))
  return {
    settlementStatus,
    netFilter,
    netCurrency,
    netMinimum,
    netMaximum,
    netSort,
    query,
    applyRange,
    rangeApplied,
    reset,
  }
}
