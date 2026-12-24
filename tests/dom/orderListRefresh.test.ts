import { afterEach, expect, test, vi } from 'vitest'
import { createApp, h, nextTick, type App } from 'vue'
import { createPinia } from 'pinia'
import OrdersView from '../../src/views/orders/index.vue'
import { request } from '../../src/api/request'
import { orderQueryLabel } from '../../src/utils/orderQueryLabel'

let app: App | undefined
let host: HTMLDivElement | undefined
afterEach(() => {
  app?.unmount()
  host?.remove()
  app = undefined
  host = undefined
  localStorage.clear()
  sessionStorage.clear()
  vi.unstubAllGlobals()
})

async function flush() {
  for (let i = 0; i < 6; i++) {
    await nextTick()
    await new Promise((resolve) => setTimeout(resolve, 0))
  }
}
function pageResponse(total: number, net: string) {
  return new Response(
    JSON.stringify({
      code: 200,
      data: {
        items: [],
        total,
        page: 1,
        page_size: 20,
        meta: {
          settlement_counts: {},
          net_settlement: {
            calculated_orders: total === 49 ? 33 : 26,
            pending_orders: 16,
            fees_only_orders: 0,
            notes: [],
            amounts: [{ currency: 'CNY', net_amount: net }],
          },
        },
      },
    }),
    { headers: { 'Content-Type': 'application/json' } },
  )
}
function mountOrders() {
  localStorage.setItem('leap-selected-store', '1')
  sessionStorage.setItem('leap-admin-session', 'test-only')
  host = document.createElement('div')
  document.body.append(host)
  app = createApp(OrdersView)
  app.use(createPinia())
  app.component('RouterLink', {
    props: ['to'],
    setup:
      (props, { slots }) =>
      () =>
        h('a', { href: props.to }, slots.default?.()),
  })
  app.mount(host)
}

test('date-picker clicks query the whole year and reject a late old response', async () => {
  const calls: { url: URL; resolve: (response: Response) => void }[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(async (input) => {
      const url = new URL(String(input), 'http://test')
      if (url.pathname.endsWith('/orders'))
        return new Promise<Response>((resolve) => calls.push({ url, resolve }))
      return new Response(JSON.stringify({ code: 200, data: [] }))
    }),
  )
  mountOrders()
  expect(calls).toHaveLength(1)
  ;(host!.querySelector('.date-custom-trigger') as HTMLButtonElement).click()
  await flush()
  const year = host!.querySelector('[aria-label="日历年份"]') as HTMLSelectElement
  const month = host!.querySelector('[aria-label="日历月份"]') as HTMLSelectElement
  year.value = '2026'
  year.dispatchEvent(new Event('change', { bubbles: true }))
  month.value = '0'
  month.dispatchEvent(new Event('change', { bubbles: true }))
  await flush()
  ;(host!.querySelector('[aria-label="2026-01-01"]') as HTMLButtonElement).click()
  month.value = '11'
  month.dispatchEvent(new Event('change', { bubbles: true }))
  await flush()
  ;(host!.querySelector('[aria-label="2026-12-31"]') as HTMLButtonElement).click()
  await flush()
  const apply = [...host!.querySelectorAll('.date-popover-actions button')].find(
    (button) => button.textContent?.trim() === '应用范围',
  ) as HTMLButtonElement
  expect(apply.disabled).toBe(false)
  apply.click()
  await flush()
  expect(calls).toHaveLength(2)
  expect(calls[1].url.searchParams.get('date_from')).toBe(new Date(2026, 0, 1).toISOString())
  expect(calls[1].url.searchParams.get('date_to')).toBe(new Date(2027, 0, 1).toISOString())
  expect(calls[1].url.searchParams.get('store_id')).toBe('1')
  expect(host!.querySelector('.date-custom-trigger')!.textContent).toContain('2026/01/01')
  calls[1].resolve(pageResponse(49, '954.430000'))
  await flush()
  expect(host!.textContent).toContain('954.43')
  expect(host!.querySelector('.count-pill')!.textContent).toBe('49')
  expect(host!.querySelector('.order-query-status')!.textContent).toContain(
    '2026/01/01 — 2026/12/31',
  )
  calls[0].resolve(pageResponse(42, '764.830000'))
  await flush()
  expect(host!.textContent).toContain('954.43')
  expect(host!.textContent).not.toContain('764.83')
  expect(host!.querySelector('.count-pill')!.textContent).toBe('49')
})

test('API reads explicitly bypass cached order and finance responses', async () => {
  const fetcher = vi.fn<typeof fetch>(
    async () => new Response(JSON.stringify({ code: 200, data: [] })),
  )
  vi.stubGlobal('fetch', fetcher)
  await request('/orders')
  expect(fetcher.mock.calls[0][1]?.cache).toBe('no-store')
})

test('returning to the visible page reloads its current filters and removes listeners when closed', async () => {
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false)
  let current = 42
  const queries: URL[] = []
  const fetcher = vi.fn<typeof fetch>(async (input) => {
    const url = new URL(String(input), 'http://test')
    if (url.pathname.endsWith('/orders')) {
      queries.push(url)
      return pageResponse(current, current === 49 ? '954.430000' : '764.830000')
    }
    return new Response(JSON.stringify({ code: 200, data: [] }))
  })
  vi.stubGlobal('fetch', fetcher)
  mountOrders()
  await flush()
  const all = [...host!.querySelectorAll('.date-preset-group button')].find(
    (button) => button.textContent?.trim() === '全部',
  ) as HTMLButtonElement
  all.click()
  await flush()
  expect(host!.querySelector('.count-pill')!.textContent).toBe('42')
  current = 49
  window.dispatchEvent(new Event('focus'))
  await flush()
  expect(queries.at(-1)!.searchParams.has('date_from')).toBe(false)
  expect(queries.at(-1)!.searchParams.get('store_id')).toBe('1')
  expect(host!.querySelector('.count-pill')!.textContent).toBe('49')
  expect(host!.textContent).toContain('954.43')
  expect(host!.querySelector('.order-query-status')!.textContent).toContain('全部时间')
  app!.unmount()
  app = undefined
  const count = queries.length
  window.dispatchEvent(new Event('focus'))
  await flush()
  expect(queries).toHaveLength(count)
})

test('the applied range label handles inclusive end dates and full-time queries', () => {
  expect(
    orderQueryLabel({
      time_field: 'ordered_at',
      date_from: new Date(2026, 0, 1).toISOString(),
      date_to: new Date(2027, 0, 1).toISOString(),
    }),
  ).toBe('下单时间 · 2026/01/01 — 2026/12/31')
  expect(orderQueryLabel({ time_field: 'signed_at' })).toBe('签收时间 · 全部时间')
})
