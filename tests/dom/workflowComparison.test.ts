import { afterEach, expect, test, vi } from 'vitest'
import { createApp, h, nextTick, ref, type App } from 'vue'
import { createPinia } from 'pinia'
import OrderWorkflowPanel from '../../src/views/analytics/components/OrderWorkflowPanel.vue'
import OrderWorkflowDrawer from '../../src/views/analytics/components/OrderWorkflowDrawer.vue'
import type { OrderWorkflowKey, OrderWorkflowSummary } from '../../src/types/orderWorkflow'
import type { Order } from '../../src/types/wb'

let app: App | undefined
let host: HTMLDivElement | undefined
afterEach(() => {
  app?.unmount()
  host?.remove()
  sessionStorage.clear()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
async function flush() {
  for (let i = 0; i < 6; i++) {
    await nextTick()
    await new Promise((resolve) => setTimeout(resolve, 0))
  }
}
const cases: [OrderWorkflowKey, string, string, number][] = [
  ['new', 'new', 'waiting', 1],
  ['delivering', 'complete', 'waiting', 6],
  ['delivering', 'complete', 'delivering_by_carrier', 6],
  ['completed', 'complete', 'sorted', 1],
  ['completed', 'complete', 'sold', 21],
  ['completed', 'complete', 'ready_for_pickup', 2],
  ['completed', 'complete', 'canceled_by_client', 1],
  ['completed', 'complete', 'canceled', 7],
  ['completed', 'cancel', 'canceled', 4],
]
const labels = {
  new: '新增',
  assembling: '配货中',
  delivering: '配送中对照',
  completed: '完成页对照',
  unknown: '待核对',
}
const workflow: OrderWorkflowSummary = {
  basis: 'api_status_inference',
  total: 49,
  oldest_snapshot_at: '2026-12-24T11:45:28Z',
  note: '分组按已同步API状态推导，不是WB网页标签原值。',
  source: 'https://dev.wildberries.cn/docs/openapi/orders-fbs',
  groups: (Object.keys(labels) as OrderWorkflowKey[]).map((key) => ({
    key,
    label: labels[key],
    rule: '按原始状态核对，不等同于已签收或已结算。',
    count: cases.filter((row) => row[0] === key).reduce((sum, row) => sum + row[3], 0),
    states: cases
      .filter((row) => row[0] === key)
      .map((row) => ({ supplier_status: row[1], wb_status: row[2], count: row[3] })),
  })),
}
const orders: { group: OrderWorkflowKey; order: Order }[] = []
let id = 1000
for (const [group, supplier, status, count] of cases) {
  for (let n = 0; n < count; n++) {
    orders.push({
      group,
      order: {
        id: id++,
        store_id: 1,
        nmId: 123,
        article: 'SKU-test',
        supplierStatus: supplier,
        wbStatus: status,
        createdAt: '2026-11-01T00:00:00Z',
        signed_at: status === 'sold' ? '2026-12-20T00:00:00Z' : null,
        synced_at: '2026-12-24T11:45:28Z',
        price: 10000,
        currencyCode: 643,
        expenses: [],
        product: { title: '订单商品标题', photo: 'https://example.com/product.jpg' },
      },
    })
  }
}
function response(data: unknown) {
  return new Response(JSON.stringify({ code: 200, data }))
}
async function mount(fetchOrders?: (url: URL) => Promise<Response>) {
  sessionStorage.setItem('leap-admin-session', 'test-only')
  const queries: URL[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(async (input) => {
      const url = new URL(String(input), 'http://test')
      if (!url.pathname.endsWith('/orders')) return response([])
      queries.push(url)
      if (fetchOrders) return fetchOrders(url)
      const rows = orders
        .filter(
          (item) =>
            item.group === url.searchParams.get('comparison_group') &&
            (!url.searchParams.get('status') ||
              item.order.wbStatus === url.searchParams.get('status')),
        )
        .map((item) => item.order)
      const page = Number(url.searchParams.get('page')),
        size = Number(url.searchParams.get('page_size'))
      return response({
        total: rows.length,
        page,
        page_size: size,
        items: rows.slice((page - 1) * size, page * size),
      })
    }),
  )
  host = document.createElement('div')
  document.body.append(host)
  app = createApp({
    setup() {
      const selected = ref<OrderWorkflowKey | null>(null)
      return () => [
        h(OrderWorkflowPanel, {
          data: workflow,
          onInspect: (key) => {
            selected.value = key
          },
        }),
        selected.value
          ? h(OrderWorkflowDrawer, {
              workflow,
              initialGroup: selected.value,
              query: { store_id: 1 },
              shopName: '测试店铺',
              onClose: () => {
                selected.value = null
              },
            })
          : null,
      ]
    },
  })
  app.use(createPinia())
  app.mount(host)
  await flush()
  return queries
}
function openCompleted() {
  ;(document.querySelector('[aria-label="完成页对照，查看36笔订单"]') as HTMLButtonElement).click()
}
test('36 comparison orders split into sold, canceled and intermediate states, and 12 delivery orders stay separate', async () => {
  const queries = await mount()
  openCompleted()
  await flush()
  expect(document.querySelector('.workflow-inference')!.textContent).toContain('不是 WB 页签原值')
  const options = [...document.querySelectorAll('[aria-label="分组内WB状态"] option')].map(
    (option) => option.textContent,
  )
  expect(options.join(' ')).toContain('已签收（21）')
  expect(options.join(' ')).toContain('卖家取消（11）')
  expect(options.join(' ')).toContain('已分拣（1）')
  expect(document.querySelectorAll('.workflow-order')).toHaveLength(20)
  expect(document.querySelector('.workflow-order')!.textContent).toContain('订单商品标题')
  const status = document.querySelector('[aria-label="分组内WB状态"]') as HTMLSelectElement
  status.value = 'canceled'
  status.dispatchEvent(new Event('change', { bubbles: true }))
  await flush()
  expect(queries.at(-1)!.searchParams.get('status')).toBe('canceled')
  expect(document.querySelectorAll('.workflow-order')).toHaveLength(11)
  expect(document.querySelector('.workflow-list-toolbar')!.textContent).toContain('11 笔')
  expect(document.querySelector('.workflow-order-status')!.textContent).toContain('canceled')
  status.value = ''
  status.dispatchEvent(new Event('change', { bubbles: true }))
  await flush()
  ;(document.querySelector('[aria-label="下一页"]') as HTMLButtonElement).click()
  await flush()
  expect(queries.at(-1)!.searchParams.get('page')).toBe('2')

  const group = document.querySelector('[aria-label="状态对照分组"]') as HTMLSelectElement
  group.value = 'delivering'
  group.dispatchEvent(new Event('change', { bubbles: true }))
  await flush()
  expect(queries.at(-1)!.searchParams.get('page')).toBe('1')
  expect(queries.at(-1)!.searchParams.has('status')).toBe(false)
  expect(document.querySelectorAll('.workflow-order')).toHaveLength(12)
  const split = document.querySelector('.workflow-breakdown')!.textContent!
  expect(split).toContain('已交运，WB待接收')
  expect(split).toContain('配送中')
  expect(split).not.toContain('已签收')
  expect(document.querySelector('.workflow-warning')).toBeNull()
})
test('the comparison export includes all 36 orders once each and keeps raw status codes', async () => {
  const queries = await mount()
  let saved: Blob | undefined
  vi.spyOn(URL, 'createObjectURL').mockImplementation((blob) => {
    saved = blob as Blob
    return 'blob:test'
  })
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  openCompleted()
  await flush()
  const button = [...document.querySelectorAll('.workflow-list-toolbar button')].find((item) =>
    item.textContent?.includes('导出核对清单'),
  ) as HTMLButtonElement
  button.click()
  await flush()
  expect(queries.at(-1)!.searchParams.get('comparison_group')).toBe('completed')
  expect(queries.at(-1)!.searchParams.get('page_size')).toBe('100')
  const csv = await saved!.text()
  const rows = csv.trim().split('\r\n')
  expect(rows).toHaveLength(37)
  expect(rows[0]).toContain('WB原始状态码')
  expect(rows[0]).toContain('商家原始状态码')
  expect(rows.slice(1).filter((row) => row.includes('"sold"'))).toHaveLength(21)
  expect(rows.slice(1).filter((row) => row.includes('"canceled"'))).toHaveLength(11)
  expect(rows.slice(1).filter((row) => row.includes('"delivering_by_carrier"'))).toHaveLength(0)
})
test('a late result from the previous group cannot replace the newly selected group', async () => {
  let old: ((response: Response) => void) | undefined
  const queries = await mount(async (url) => {
    if (url.searchParams.get('comparison_group') === 'completed')
      return new Promise((resolve) => {
        old = resolve
      })
    return response({
      total: 12,
      page: 1,
      page_size: 20,
      items: orders.filter((item) => item.group === 'delivering').map((item) => item.order),
    })
  })
  openCompleted()
  await flush()
  const group = document.querySelector('[aria-label="状态对照分组"]') as HTMLSelectElement
  group.value = 'delivering'
  group.dispatchEvent(new Event('change', { bubbles: true }))
  await flush()
  old!(response({ total: 36, page: 1, page_size: 20, items: [] }))
  await flush()
  expect(queries.at(-1)!.searchParams.get('comparison_group')).toBe('delivering')
  expect(document.querySelector('.workflow-list-toolbar')!.textContent).toContain('12 笔')
  expect(document.querySelectorAll('.workflow-order')).toHaveLength(12)
  expect(document.querySelector('.workflow-warning')).toBeNull()
})
