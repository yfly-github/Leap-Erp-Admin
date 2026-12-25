import { afterEach, expect, test, vi } from 'vitest'
import { createApp, nextTick, ref, type App } from 'vue'
import { requestDownload } from '../../src/api/request'
import { useOrderAuditDownload } from '../../src/composables/useOrderAuditDownload'
import OrderNetAmountCell from '../../src/views/orders/components/OrderNetAmountCell.vue'

let app: App | undefined
let host: HTMLDivElement | undefined
afterEach(() => {
  app?.unmount()
  host?.remove()
  app = undefined
  host = undefined
  sessionStorage.clear()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

test('audit download keeps store/date filters and downloads all pages with authentication', async () => {
  sessionStorage.setItem('leap-admin-session', 'test-only')
  const fetcher = vi.fn<typeof fetch>(
    async () =>
      new Response('PK-test-file', {
        headers: { 'Content-Type': 'application/zip', 'X-Order-Count': '49' },
      }),
  )
  vi.stubGlobal('fetch', fetcher)
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:download')
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  const query = ref({ store_id: 1, date_from: '2026-12-01T00:00:00Z', page: 3, page_size: 10 })
  let run: () => Promise<void> = async () => {}
  host = document.createElement('div')
  app = createApp({
    setup() {
      run = useOrderAuditDownload(query).exportOrders
      return () => null
    },
  })
  app.mount(host)
  await run()
  const url = new URL(String(fetcher.mock.calls[0][0]), 'http://test')
  expect(url.pathname).toBe('/api/v1/wb-admin/orders/export')
  expect(url.searchParams.get('store_id')).toBe('1')
  expect(url.searchParams.get('date_from')).toBe('2026-12-01T00:00:00Z')
  expect(url.searchParams.has('page')).toBe(false)
  expect(url.searchParams.has('page_size')).toBe(false)
  expect(fetcher.mock.calls[0][1]?.headers).toEqual({ Authorization: 'Bearer test-only' })
  expect(click).toHaveBeenCalledOnce()
})

test('in-progress and failed responses cannot be downloaded as a ZIP', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(
      async () =>
        new Response(JSON.stringify({ detail: '订单或财务正在同步' }), {
          status: 409,
          headers: { 'Content-Type': 'application/json' },
        }),
    ),
  )
  await expect(requestDownload('/orders/export')).rejects.toThrow('订单或财务正在同步')
})

test('an observed sale without financial vouchers is clearly marked unbilled', async () => {
  host = document.createElement('div')
  app = createApp(OrderNetAmountCell, {
    settlement: {
      currencies: [],
      status: 'pending',
      sync_status: 'success',
      notes: [],
      pending_event: 'sale_unbilled',
    },
  })
  app.mount(host)
  await nextTick()
  expect(host.textContent).toContain('已成交 · 待出账')
  expect(host.textContent).not.toContain('0.00')
})
