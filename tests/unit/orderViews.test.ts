import test from 'node:test'
import assert from 'node:assert/strict'
import { ref } from 'vue'
import { useOrderViews } from '../../src/composables/useOrderViews.ts'
import type { NetAmountFilter, SettlementStatusFilter } from '../../src/types/settlement.ts'

function setup() {
  const filters = {
    status: ref(''),
    supplierStatus: ref(''),
    settlement: {
      settlementStatus: ref<SettlementStatusFilter>(''),
      netFilter: ref<NetAmountFilter>(''),
      netCurrency: ref('RUB'),
      netMinimum: ref(''),
      netMaximum: ref(''),
      netSort: ref('newest'),
    },
  }
  return { filters, ...useOrderViews(filters) }
}

test('common views select exact financial and WB states without changing currency', () => {
  const { filters, view } = setup()
  view.value = 'signed_pending'
  assert.equal(filters.status.value, 'sold')
  assert.equal(filters.settlement.settlementStatus.value, 'pending')
  view.value = 'negative'
  assert.equal(filters.status.value, '')
  assert.equal(filters.settlement.settlementStatus.value, 'calculated')
  assert.equal(filters.settlement.netFilter.value, 'negative')
  assert.equal(filters.settlement.netCurrency.value, 'RUB')
  view.value = 'fees_only'
  assert.equal(filters.settlement.netFilter.value, '')
  assert.equal(filters.settlement.settlementStatus.value, 'fees_only')
  view.value = 'all'
  assert.equal(filters.settlement.settlementStatus.value, '')
})

test('extra filters are counted while custom combinations remain visible', () => {
  const { filters, view, advancedCount } = setup()
  assert.equal(advancedCount.value, 1)
  filters.supplierStatus.value = 'confirm'
  filters.settlement.netSort.value = 'net_asc'
  assert.equal(advancedCount.value, 3)
  assert.equal(view.value, 'custom')
  view.value = 'incomplete'
  assert.equal(filters.supplierStatus.value, '')
  assert.equal(filters.settlement.netSort.value, 'newest')
  assert.equal(view.value, 'incomplete')
  filters.status.value = 'sold'
  assert.equal(view.value, 'custom')
})
