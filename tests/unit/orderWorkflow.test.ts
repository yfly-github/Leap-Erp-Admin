import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { createServer, type ViteDevServer } from 'vite'
import { nextTick } from 'vue'
import type { Order } from '../../src/types/wb.ts'

let server: ViteDevServer
before(async () => {
  server = await createServer({
    root: fileURLToPath(new URL('../../', import.meta.url)),
    server: { middlewareMode: true, hmr: false, ws: false },
    optimizeDeps: { noDiscovery: true, include: [] },
    appType: 'custom',
    logLevel: 'error',
  })
})
after(async () => {
  await server?.close()
})

test('view switching produces stable applied queries after the real filter watchers finish', async () => {
  const { useOrderFilters } = await server.ssrLoadModule('/src/composables/useOrderFilters.ts')
  const { useOrderViews } = await server.ssrLoadModule('/src/composables/useOrderViews.ts')
  const filters = useOrderFilters('3months')
  const { view } = useOrderViews(filters)
  const dateFrom = filters.query.value.date_from
  for (const selected of [
    'negative',
    'signed_pending',
    'incomplete',
    'fees_only',
    'all',
    'negative',
  ]) {
    view.value = selected
    await nextTick()
    assert.equal(view.value, selected)
    assert.equal(filters.query.value.date_from, dateFrom)
    if (selected === 'negative') {
      assert.equal(filters.query.value.net_filter, 'negative')
      assert.equal(filters.query.value.settlement_status, 'calculated')
    }
    if (selected === 'signed_pending') {
      assert.equal(filters.query.value.status, 'sold')
      assert.equal(filters.query.value.net_filter, '')
      assert.equal(filters.query.value.settlement_status, 'pending')
    }
  }
})

test('CSV keeps separate currencies and leaves unknown settlements empty', async () => {
  const { orderCsv } = await server.ssrLoadModule('/src/utils/orderCsv.ts')
  const base: Order = {
    id: 123,
    store_id: 1,
    article: '=UNTRUSTED()',
    nmId: 10,
    createdAt: '2026-12-24T00:00:00Z',
    wbStatus: 'sold',
    supplierStatus: 'complete',
    price: null,
    currencyCode: 156,
    synced_at: '2026-12-24T00:00:00Z',
    expenses: [],
  }
  const csv = orderCsv(
    [
      base,
      {
        ...base,
        id: 124,
        settlement: {
          status: 'calculated',
          sync_status: 'success',
          notes: [],
          currencies: ['CNY', 'RUB'].map((currency) => ({
            currency,
            rows: 1,
            state: 'ready',
            sales_settlement: '100.123456',
            return_settlement: '0',
            payout_amount: '100.123456',
            fee_amount: '2.000000',
            net_amount: '98.123456',
            reasons: [],
            fees: [],
            last_report_date: null,
            synced_at: null,
          })),
        },
      },
    ],
    () => '测试店铺',
  )
  const lines = csv.split('\r\n')
  assert.equal(lines.length, 4)
  assert.ok(lines[1].includes('"待结算","","","","","",""'))
  assert.ok(lines[1].includes("'=UNTRUSTED()"))
  assert.ok(lines[2].includes('"CNY","100.123456"'))
  assert.ok(lines[3].includes('"RUB","100.123456"'))
})
