import test from 'node:test'
import assert from 'node:assert/strict'
import type { Order } from '../../src/types/wb.ts'
import { useOrderInspector } from '../../src/composables/useOrderInspector.ts'

const order: Order = {
  store_id: 1,
  id: 123,
  article: 'SKU',
  nmId: 7,
  createdAt: '2026-12-24T00:00:00Z',
  price: 100,
  currencyCode: 156,
  supplierStatus: 'complete',
  wbStatus: 'sold',
  synced_at: '2026-12-24T00:00:00Z',
  expenses: [],
}

test('every order detail section can return to overview or move to another section', () => {
  const inspector = useOrderInspector()
  inspector.open(order)
  for (const section of ['history', 'expenses', 'settlement'] as const) {
    inspector.navigate(section)
    assert.equal(inspector.current.value?.section, section)
    assert.equal(inspector.current.value?.order, order)
    inspector.navigate('overview')
    assert.equal(inspector.current.value?.section, 'overview')
  }
  inspector.navigate('history')
  inspector.navigate('expenses')
  inspector.navigate('settlement')
  assert.equal(inspector.current.value?.order, order)
  assert.equal(inspector.current.value?.section, 'settlement')
})

test('direct section entry keeps shop scope and closing removes the entire inspector', () => {
  const inspector = useOrderInspector()
  inspector.open(order, 'expenses')
  const otherShop = { ...order, store_id: 2 }
  inspector.open(otherShop, 'history')
  inspector.navigate('settlement')
  assert.equal(inspector.current.value?.order.store_id, 2)
  inspector.close()
  assert.equal(inspector.current.value, null)
  inspector.navigate('history')
  assert.equal(inspector.current.value, null)
})
