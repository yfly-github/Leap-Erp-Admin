import { afterEach, expect, test, vi } from 'vitest'
import { createApp, nextTick, type App } from 'vue'
import { createPinia } from 'pinia'
import ReconciliationOverview from '../../src/views/analytics/components/ReconciliationOverview.vue'
import AnalyticsView from '../../src/views/analytics/index.vue'
import type { ReconciliationGroup } from '../../src/types/reconciliation'

let app: App | undefined
let host: HTMLDivElement | undefined
afterEach(() => {
  app?.unmount()
  host?.remove()
  localStorage.clear()
  sessionStorage.clear()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
async function flush() {
  for (let i = 0; i < 6; i++) {
    await nextTick()
    await new Promise((resolve) => setTimeout(resolve, 0))
  }
}
function selectedNet(url: URL) {
  if (!url.searchParams.has('date_from')) return '954.43'
  const start = new Date(url.searchParams.get('date_from')!)
  if (start.getMonth() === 11 && start.getDate() === 18) return '0'
  return start.getMonth() === 11 ? '77.43' : '204.93'
}
function group(url: URL): ReconciliationGroup {
  const net = selectedNet(url)
  return {
    store_id: 1,
    store_name: '测试店铺',
    currency: 'CNY',
    status: 'explained',
    selected_net: net,
    selected_rows: net === '0' ? 0 : net === '954.43' ? 54 : 9,
    account_balance: '954.43',
    balance_at: '2026-12-24T10:00:00Z',
    balance_error: null,
    difference: (954.43 - Number(net)).toFixed(2),
    ledger_net: '954.43',
    report_net: '954.43',
    unexplained_amount: '0',
    report_difference: '0',
    report_mismatched_count: 0,
    report_missing_count: 0,
    report_date_from: '2026-10-01',
    report_date_to: '2026-12-23',
    categories:
      net === '954.43'
        ? []
        : [
            {
              key: 'outside',
              label: '筛选范围外订单收支',
              rows: net === '0' ? 54 : 45,
              order_references: net === '0' ? 33 : 28,
              missing_fields: 0,
              payout_amount: (1560.67 - Number(net)).toFixed(2),
              fee_amount: '606.24',
              logistics_amount: '485.50',
              penalty_amount: '120.74',
              other_fee_amount: '0',
              net_amount: (954.43 - Number(net)).toFixed(2),
            },
          ],
  }
}
function statistics(url: URL) {
  return {
    summary: { total: 19, sold: 4, canceled: 1, pending: 14, unknown: 0 },
    amounts: [],
    converted_amounts: [],
    daily: [],
    distribution: [],
    stores: [],
    finance: {
      amounts: [],
      sync: [],
      expenses: { matched: [], unallocated: [], notes: [] },
      net_settlement: {
        calculated_orders: 5,
        pending_orders: 14,
        fees_only_orders: 1,
        amounts: [],
        notes: [],
      },
      reconciliation: { groups: [group(url)], notes: [] },
    },
  }
}
function records(url: URL) {
  const outside = url.searchParams.get('bucket') === 'outside'
  const net = outside ? group(url).difference! : selectedNet(url)
  const total = outside
    ? selectedNet(url) === '0'
      ? 54
      : 45
    : net === '0'
      ? 0
      : url.searchParams.has('date_from')
        ? 9
        : 54
  const result = {
    total,
    page: Number(url.searchParams.get('page')),
    page_size: Number(url.searchParams.get('page_size')),
    items: [
      {
        key: '1:CNY:order:42',
        store_id: 1,
        currency: 'CNY',
        order_id: 42,
        wb_order_id: 42,
        article: 'test',
        ordered_at: '2026-12-03T00:00:00Z',
        ambiguous: false,
        record_count: 1,
        accounting_from: '2027-01-05',
        accounting_to: '2027-01-05',
        missing_fields: 0,
        sales_amount: '77.43',
        refund_amount: '0',
        payout_amount: '77.43',
        fee_amount: '0',
        net_amount: '77.43',
        logistics_amount: '0',
        penalty_amount: '0',
        other_fee_amount: '0',
        records: [
          {
            store_id: 1,
            report_id: '1',
            row_id: '1',
            currency: 'CNY',
            accounting_date: '2027-01-05',
            operation: '销售',
            document_type: '销售',
            reason: null,
            items: [],
            order_id: 42,
            wb_order_id: 42,
            srid: 'test',
            ordered_at: '2026-12-03T00:00:00Z',
            article: 'test',
            payout_amount: '77.43',
            fee_amount: '0',
            net_amount: '77.43',
            missing_fields: 0,
          },
        ],
      },
    ],
    meta: {
      group_count: total,
      unfiltered_total: total,
      accounting_from: null,
      accounting_to: null,
      summary: {
        currency: 'CNY',
        rows: total,
        missing_fields: 0,
        payout_amount: net,
        fee_amount: '0',
        net_amount: net,
      },
    },
  }
  if (total === 0) result.items = []
  if (outside && result.items[0]) {
    result.items[0].ordered_at = '2026-11-25T05:12:39Z'
    result.items[0].accounting_from = '2026-12-22'
    result.items[0].accounting_to = '2026-12-22'
  }
  return result
}
function reply(data: unknown) {
  return new Response(JSON.stringify({ code: 200, data }))
}
async function mount(fetchStatistics?: (url: URL) => Promise<Response>) {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 11, 24, 12))
  localStorage.setItem('leap-selected-store', '1')
  sessionStorage.setItem('leap-admin-session', 'test-only')
  const statisticsQueries: URL[] = []
  const recordQueries: URL[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(async (input) => {
      const url = new URL(String(input), 'http://test')
      if (url.pathname.endsWith('/analytics/orders')) {
        statisticsQueries.push(url)
        return fetchStatistics ? fetchStatistics(url) : reply(statistics(url))
      }
      if (url.pathname.endsWith('/reconciliation/records')) {
        recordQueries.push(url)
        return reply(records(url))
      }
      return reply([])
    }),
  )
  host = document.createElement('div')
  document.body.append(host)
  app = createApp(AnalyticsView)
  app.use(createPinia())
  app.mount(host)
  await flush()
  const inspect = [...host.querySelectorAll('.balance-reconciliation button')].find((button) =>
    button.textContent?.trim().startsWith('对账明细'),
  ) as HTMLButtonElement
  inspect.click()
  await flush()
  return { statisticsQueries, recordQueries }
}
function preset(label: string) {
  const button = [
    ...document.querySelectorAll('.recon-shared-period .date-preset-group button'),
  ].find((item) => item.textContent?.trim() === label) as HTMLButtonElement
  button.click()
}
test('one shared period updates both home totals and reconciliation records without an extra accounting range', async () => {
  const { statisticsQueries, recordQueries } = await mount()
  expect(document.querySelectorAll('.recon-content .date-range-control')).toHaveLength(1)
  expect(document.querySelector('.recon-accounting-filter')).toBeNull()
  expect(document.querySelector('.recon-shared-period')!.textContent).toContain('与首页共用')
  expect(
    document.querySelector('.recon-shared-period .date-custom-trigger')!.textContent,
  ).toContain('2026/11/25')
  expect(recordQueries.at(-1)!.searchParams.get('bucket')).toBe('selected')
  expect(recordQueries.at(-1)!.searchParams.get('view')).toBe('orders')
  expect(recordQueries.at(-1)!.searchParams.get('date_from')).toBe(
    statisticsQueries.at(-1)!.searchParams.get('date_from'),
  )
  preset('全部')
  await flush()
  expect(statisticsQueries.at(-1)!.searchParams.has('date_from')).toBe(false)
  expect(recordQueries.at(-1)!.searchParams.has('date_from')).toBe(false)
  expect(document.querySelector('.recon-overview')!.textContent).toContain('954.43')
  expect(document.querySelector('.recon-record-summary')!.textContent).toContain('954.43')
  const homeAll = [...host!.querySelectorAll('.date-preset-group button')].find(
    (button) => button.textContent?.trim() === '全部',
  )!
  expect(homeAll.getAttribute('aria-pressed')).toBe('true')
  for (const url of recordQueries) {
    expect(url.searchParams.has('accounting_from')).toBe(false)
    expect(url.searchParams.has('accounting_to')).toBe(false)
  }
  expect(document.querySelector('.recon-records')!.textContent).toContain('2027')
})
test('shared time basis updates the home page and date changes reset record pagination', async () => {
  const { statisticsQueries, recordQueries } = await mount()
  const basis = document.querySelector('[aria-label="共用时间口径"]') as HTMLSelectElement
  basis.value = 'signed_at'
  basis.dispatchEvent(new Event('change', { bubbles: true }))
  await flush()
  expect(statisticsQueries.at(-1)!.searchParams.get('time_field')).toBe('signed_at')
  expect(recordQueries.at(-1)!.searchParams.get('time_field')).toBe('signed_at')
  expect((host!.querySelector('[aria-label="时间类型"]') as HTMLSelectElement).value).toBe(
    'signed_at',
  )
  preset('全部')
  await flush()
  ;(document.querySelector('[aria-label="下一页"]') as HTMLButtonElement).click()
  await flush()
  expect(recordQueries.at(-1)!.searchParams.get('page')).toBe('2')
  preset('本月')
  await flush()
  expect(recordQueries.at(-1)!.searchParams.get('page')).toBe('1')
  expect(recordQueries.at(-1)!.searchParams.get('date_from')).toBe(
    new Date(2026, 11, 1).toISOString(),
  )
  expect(document.querySelector('.recon-overview')!.textContent).toContain('77.43')
  expect(document.querySelector('.recon-record-summary')!.textContent).toContain('77.43')
})
test('stale home results cannot replace the currently shared period and its subtotal', async () => {
  let finishOld: ((response: Response) => void) | undefined
  const { recordQueries } = await mount(async (url) => {
    if (!url.searchParams.has('date_from'))
      return new Promise((resolve) => {
        finishOld = resolve
      })
    return reply(statistics(url))
  })
  preset('全部')
  await flush()
  expect(document.querySelector('.recon-overview')).toBeNull()
  expect(document.querySelector('.recon-record-summary')).toBeNull()
  preset('本月')
  await flush()
  expect(document.querySelector('.recon-overview')!.textContent).toContain('77.43')
  finishOld!(reply(statistics(new URL('http://test/analytics/orders'))))
  await flush()
  expect(document.querySelector('.recon-overview')!.textContent).toContain('77.43')
  expect(document.querySelector('.recon-record-summary')!.textContent).toContain('77.43')
  expect(recordQueries.at(-1)!.searchParams.get('date_from')).toBe(
    new Date(2026, 11, 1).toISOString(),
  )
})

function inspectOutside() {
  ;(document.querySelector('[aria-label="查看范围外订单收支"]') as HTMLButtonElement).click()
}
test('changing to seven days returns to selected orders and distinguishes pending income from outside receipts', async () => {
  const { recordQueries } = await mount()
  expect(document.querySelector('[aria-label="对账明细范围"]')).toBeNull()
  inspectOutside()
  await flush()
  expect(document.querySelector('.recon-back-to-selected')).not.toBeNull()
  expect(document.querySelector('.recon-record-summary')!.textContent).toContain('范围外收支合计')
  preset('近 7 天')
  await flush()
  expect(recordQueries.at(-1)!.searchParams.get('bucket')).toBe('selected')
  expect(recordQueries.at(-1)!.searchParams.get('date_from')).toBe(
    new Date(2026, 11, 18).toISOString(),
  )
  const balance = document.querySelector('.recon-selected-balance')!
  expect(balance.textContent).toContain('暂无已核算收支')
  expect(balance.textContent).not.toContain('0.00')
  expect(document.querySelector('.recon-record-summary')).toBeNull()
  expect(document.querySelector('.recon-scope-notice')).toBeNull()
  expect(document.querySelector('.recon-list-message')!.textContent).toContain('未结算订单')

  inspectOutside()
  await flush()
  expect(document.querySelector('.recon-scope-notice')!.textContent).toContain('不属于当前筛选范围')
  const subtotal = document.querySelector('.recon-record-summary')!
  expect(subtotal.textContent).toContain('范围外收支合计')
  expect(subtotal.textContent).toContain('954.43')
  const card = document.querySelector('.recon-order > summary')!
  expect(card.textContent).toContain('下单 2026/11/25')
  expect(card.textContent).toContain('记账 2026-12-22')
  ;(document.querySelector('.recon-back-to-selected') as HTMLButtonElement).click()
  await flush()
  expect(recordQueries.at(-1)!.searchParams.get('bucket')).toBe('selected')
  expect(document.querySelector('.recon-record-summary')).toBeNull()
})
test('refreshing the same order scope preserves the explicitly chosen outside view and page', async () => {
  const { recordQueries } = await mount()
  inspectOutside()
  await flush()
  ;(document.querySelector('[aria-label="下一页"]') as HTMLButtonElement).click()
  await flush()
  const update = [...host!.querySelectorAll('button')].find(
    (button) => button.textContent?.trim() === '更新统计',
  ) as HTMLButtonElement
  update.click()
  await flush()
  expect(recordQueries.at(-1)!.searchParams.get('bucket')).toBe('outside')
  expect(recordQueries.at(-1)!.searchParams.get('page')).toBe('2')
  expect(document.querySelector('.recon-record-summary')!.textContent).toContain('范围外收支合计')
})

test('posted records that actually net to zero keep their zero amount', () => {
  host = document.createElement('div')
  document.body.append(host)
  app = createApp(ReconciliationOverview, {
    group: {
      ...group(new URL('http://test/analytics/orders')),
      selected_rows: 2,
      selected_net: '0',
    },
  })
  app.mount(host)
  const balance = host.querySelector('.recon-selected-balance')!
  expect(balance.textContent).toContain('CNY 0.00')
  expect(balance.textContent).not.toContain('暂无已核算收支')
})
