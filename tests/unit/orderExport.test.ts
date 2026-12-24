import test from 'node:test'
import assert from 'node:assert/strict'
import type { Order, PageQuery } from '../../src/types/wb.ts'
import { collectFilteredOrders, csvCell, serializeCsv } from '../../src/utils/orderExport.ts'

function order(id: number, store_id = 1): Order {
  return {
    id,
    store_id,
    article: 'SKU',
    nmId: 1,
    createdAt: '2026-12-24T00:00:00Z',
    price: null,
    currencyCode: 156,
    supplierStatus: null,
    wbStatus: null,
    synced_at: '2026-12-24T00:00:00Z',
    expenses: [],
  }
}

test('export reads all pages with a captured filter and keeps identical IDs in separate shops', async () => {
  const query: Partial<PageQuery> = {
    store_id: 1,
    status: 'sold',
    net_filter: 'negative',
    search: 'SKU',
  }
  const seen: PageQuery[] = []
  const rows = await collectFilteredOrders(
    async (page) => {
      seen.push(page)
      query.search = 'changed'
      return {
        items: page.page === 1 ? [order(10), order(10, 2)] : [order(12)],
        total: 3,
        page: page.page,
        page_size: 2,
      }
    },
    query,
    new AbortController().signal,
  )
  assert.equal(rows.length, 3)
  assert.equal(seen.length, 2)
  assert.equal(seen[1].search, 'SKU')
  assert.equal(seen[1].net_filter, 'negative')
  assert.equal(seen[1].page_size, 100)
})

test('changed totals, duplicate pages, premature empty pages and cancellation never yield partial exports', async () => {
  for (const failure of ['total', 'duplicate', 'empty']) {
    await assert.rejects(
      collectFilteredOrders(
        async (page) => ({
          items: page.page === 1 ? [order(1)] : failure === 'duplicate' ? [order(1)] : [],
          total: failure === 'total' && page.page > 1 ? 3 : 2,
          page: page.page,
          page_size: 1,
        }),
        {},
        new AbortController().signal,
      ),
    )
  }
  const controller = new AbortController()
  await assert.rejects(
    collectFilteredOrders(
      async (page) => {
        controller.abort()
        return { items: [order(1)], total: 1, page: page.page, page_size: 100 }
      },
      {},
      controller.signal,
    ),
    { name: 'AbortError' },
  )
})

test('CSV preserves decimal precision, Chinese text and safely escapes spreadsheet content', () => {
  assert.equal(csvCell('-0.250000'), '"-0.250000"')
  assert.equal(csvCell('999999999999999999.123456'), '"999999999999999999.123456"')
  assert.equal(csvCell('=HYPERLINK("x")'), '"\'=HYPERLINK(""x"")"')
  assert.equal(csvCell(' +SUM(A1)'), '"\' +SUM(A1)"')
  assert.equal(csvCell('a,b\nc'), '"a,b\nc"')
  assert.equal(
    serializeCsv([
      ['店铺', null],
      ['测试', 0],
    ]),
    '\uFEFF"店铺",""\r\n"测试","0"',
  )
})
