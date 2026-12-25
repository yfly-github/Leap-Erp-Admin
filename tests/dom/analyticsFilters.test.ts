import { afterEach, expect, test, vi } from 'vitest'
import { createApp, nextTick, type App } from 'vue'
import { createPinia } from 'pinia'
import AnalyticsView from '../../src/views/analytics/index.vue'
import DailyOrderChart from '../../src/views/analytics/components/DailyOrderChart.vue'

let app: App | undefined
let host: HTMLDivElement | undefined
afterEach(() => {
  app?.unmount()
  host?.remove()
  app = undefined
  host = undefined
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
function choose(select: HTMLSelectElement, value: string) {
  select.value = value
  select.dispatchEvent(new Event('change', { bubbles: true }))
}
const statistics = {
  summary: { total: 19, sold: 4, canceled: 0, returned: 1, pending: 14, unknown: 0 },
  amounts: [],
  stores: [],
  distribution: [],
  daily: [{ date: '2026-12-24', count: 2, sold: 1, canceled: 0, returned: 0 }],
  finance: {
    amounts: [],
    sync: [],
    expenses: { matched: [], unallocated: [], notes: [] },
    net_settlement: {
      calculated_orders: 0,
      pending_orders: 19,
      fees_only_orders: 0,
      amounts: [],
      notes: [],
    },
    reconciliation: { groups: [] },
  },
}
async function mountAnalytics(withWorkflow = false) {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 11, 24, 12))
  const queries: URL[] = []
  localStorage.setItem('leap-selected-store', '1')
  sessionStorage.setItem('leap-admin-session', 'test-only')
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(async (input) => {
      const url = new URL(String(input), 'http://test')
      if (url.pathname.endsWith('/analytics/orders')) queries.push(url)
      const all = !url.searchParams.has('date_from')
      const workflow = {
        basis: 'api_status_inference',
        total: all ? 49 : 19,
        oldest_snapshot_at: '2026-12-24T11:45:28Z',
        note: '状态推导，不是WB网页标签原值。',
        source: 'https://dev.wildberries.cn/docs/openapi/orders-fbs',
        groups: [
          { key: 'new', label: '新增', count: 1, rule: '', states: [] },
          { key: 'assembling', label: '配货中', count: 0, rule: '', states: [] },
          { key: 'delivering', label: '配送中对照', count: 12, rule: '', states: [] },
          { key: 'completed', label: '完成页对照', count: all ? 36 : 6, rule: '', states: [] },
          { key: 'unknown', label: '待核对', count: 0, rule: '', states: [] },
        ],
      }
      const result = withWorkflow
        ? {
            ...statistics,
            workflow,
            summary: all
              ? { total: 49, sold: 21, canceled: 11, returned: 1, pending: 16, unknown: 0 }
              : statistics.summary,
          }
        : statistics
      const other = url.pathname.endsWith('/orders')
        ? { items: [], total: 0, page: 1, page_size: 20 }
        : []
      return new Response(
        JSON.stringify({
          code: 200,
          data: url.pathname.endsWith('/analytics/orders') ? result : other,
        }),
      )
    }),
  )
  host = document.createElement('div')
  document.body.append(host)
  app = createApp(AnalyticsView)
  app.use(createPinia())
  app.mount(host)
  await flush()
  return queries
}

test('analytics starts with 30 inclusive days and resetting restores that range', async () => {
  const queries = await mountAnalytics()
  const first = queries.at(-1)!.searchParams
  expect(first.get('date_from')).toBe(new Date(2026, 10, 25).toISOString())
  expect(first.get('date_to')).toBe(new Date(2026, 11, 25).toISOString())
  const all = [...host!.querySelectorAll('.date-preset-group button')].find(
    (button) => button.textContent?.trim() === '全部',
  ) as HTMLButtonElement
  all.click()
  await flush()
  expect(queries.at(-1)!.searchParams.has('date_from')).toBe(false)
  ;(host!.querySelector('[aria-label="重置订单筛选"]') as HTMLButtonElement).click()
  await flush()
  expect(queries.at(-1)!.searchParams.get('date_from')).toBe(first.get('date_from'))
  expect(queries.at(-1)!.searchParams.get('time_field')).toBe('ordered_at')
})

test('all analytics filters open once, remain visible as chips, and clearing preserves dates', async () => {
  const queries = await mountAnalytics()
  const originalDate = queries.at(-1)!.searchParams.get('date_from')
  const toggle = host!.querySelector('.order-filter-expand') as HTMLButtonElement
  toggle.click()
  await flush()
  expect(host!.querySelector('.order-more-toggle')).toBeNull()
  expect(host!.querySelector('[aria-label="商家订单状态"]')).not.toBeNull()
  expect(host!.querySelector('[aria-label="扣费后金额币种"]')).not.toBeNull()
  choose(host!.querySelector('[aria-label="WB 订单状态"]')!, 'sold')
  await flush()
  expect(queries.at(-1)!.searchParams.get('status')).toBe('sold')
  toggle.click()
  await flush()
  const chip = host!.querySelector('[aria-label="移除筛选：WB 状态：已签收"]') as HTMLButtonElement
  expect(chip).not.toBeNull()
  chip.click()
  await flush()
  expect(queries.at(-1)!.searchParams.has('status')).toBe(false)
  expect(queries.at(-1)!.searchParams.get('date_from')).toBe(originalDate)
  toggle.click()
  await flush()
  choose(host!.querySelector('[aria-label="扣费后金额筛选"]')!, 'range')
  await flush()
  expect(host!.querySelector('.order-filter-chip')).toBeNull()
  const minimum = host!.querySelector('[aria-label="最低扣费后金额"]') as HTMLInputElement
  const maximum = host!.querySelector('[aria-label="最高扣费后金额"]') as HTMLInputElement
  minimum.value = '-10'
  minimum.dispatchEvent(new Event('input', { bubbles: true }))
  maximum.value = '0'
  maximum.dispatchEvent(new Event('input', { bubbles: true }))
  await flush()
  ;(host!.querySelector('.net-range-inputs button') as HTMLButtonElement).click()
  await flush()
  expect(queries.at(-1)!.searchParams.get('net_filter')).toBe('range')
  expect(queries.at(-1)!.searchParams.get('net_min')).toBe('-10')
  expect(host!.querySelector('.order-filter-chips')!.textContent).toContain('-10 — 0 CNY')
  ;(host!.querySelector('.order-filter-clear') as HTMLButtonElement).click()
  await flush()
  expect(queries.at(-1)!.searchParams.has('net_filter')).toBe(false)
  expect(queries.at(-1)!.searchParams.get('date_from')).toBe(originalDate)
  choose(host!.querySelector('[aria-label="扣费后金额筛选"]')!, 'nonzero')
  await flush()
  expect(queries.at(-1)!.searchParams.get('net_filter')).toBe('nonzero')
  expect(host!.querySelector('[aria-label="移除筛选：扣费后金额：不等于 0 CNY"]')).not.toBeNull()
})

test('trend hover shows the selected day, clips old dates, and supports keyboard zero-day inspection', async () => {
  host = document.createElement('div')
  document.body.append(host)
  app = createApp(DailyOrderChart, {
    start: '2026-11-25',
    end: '2026-12-24',
    data: [
      {
        date: '2026-09-06',
        count: 7,
        sold: 4,
        canceled: 1,
        seller_canceled: 0,
        buyer_canceled: 1,
        carrier_canceled: 0,
        canceled_unknown: 0,
        returned: 2,
      },
      {
        date: '2026-11-25',
        count: 3,
        sold: 1,
        canceled: 1,
        seller_canceled: 1,
        buyer_canceled: 0,
        carrier_canceled: 0,
        canceled_unknown: 0,
        returned: 1,
      },
      {
        date: '2026-12-24',
        count: 2,
        sold: 1,
        canceled: 0,
        seller_canceled: 0,
        buyer_canceled: 0,
        carrier_canceled: 0,
        canceled_unknown: 0,
        returned: 0,
      },
    ],
  })
  app.mount(host)
  await flush()
  const svg = host.querySelector('svg[role="img"]')!
  vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 800, 255))
  const canvas = host.querySelector('.daily-chart-canvas') as HTMLElement
  canvas.dispatchEvent(
    new PointerEvent('pointermove', { clientX: 48, clientY: 100, bubbles: true }),
  )
  await flush()
  expect(host.querySelector('[role="tooltip"]')!.textContent).toContain('2026/11/25')
  expect(host.querySelector('[role="tooltip"]')!.textContent).not.toContain('2026/09/06')
  expect(host.querySelector('[role="tooltip"] .active')!.textContent?.replace(/\s/g, '')).toContain(
    '订单总量3笔',
  )
  // Multi-series: all dimensions visible at once, no dropdown switch needed.
  expect(host.querySelector('[aria-label="趋势指标"]')).toBeNull()
  expect(host.querySelector('[aria-label="趋势曲线开关"]')).not.toBeNull()
  const tooltipText = host.querySelector('[role="tooltip"]')!.textContent?.replace(/\s/g, '') ?? ''
  expect(tooltipText).toContain('订单总量3笔')
  expect(tooltipText).toContain('卖家取消1笔')
  expect(tooltipText).toContain('买家取消0笔')
  expect(tooltipText).toContain('拒收/退回1笔')
  expect(svg.querySelectorAll('polyline').length).toBeGreaterThanOrEqual(7)
  // Legend toggle hides a series without affecting others.
  const sellerLegend = [...host.querySelectorAll('.daily-chart-legend-item')].find((b) =>
    b.textContent?.includes('卖家取消'),
  ) as HTMLButtonElement
  expect(sellerLegend).toBeTruthy()
  sellerLegend.click()
  await flush()
  canvas.dispatchEvent(
    new PointerEvent('pointermove', { clientX: 48, clientY: 100, bubbles: true }),
  )
  await flush()
  expect(host.querySelector('[role="tooltip"] .dimmed')?.textContent?.replace(/\s/g, '')).toContain(
    '卖家取消1笔',
  )
  sellerLegend.click()
  await flush()
  canvas.dispatchEvent(
    new PointerEvent('pointermove', { clientX: 758, clientY: 100, bubbles: true }),
  )
  await flush()
  expect(host.querySelector('[role="tooltip"]')!.textContent).toContain('2026/12/24')
  canvas.dispatchEvent(new PointerEvent('pointerleave'))
  await flush()
  expect(host.querySelector('[role="tooltip"]')).toBeNull()
  canvas.focus()
  canvas.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))
  await flush()
  expect(host.querySelector('[role="tooltip"]')!.textContent).toContain('2026/12/23')
  expect(host.querySelector('[role="tooltip"] .active')!.textContent?.replace(/\s/g, '')).toContain(
    '订单总量0笔',
  )
})

test('open-ended trend range extends to today instead of stopping at the last data row', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 11, 25, 12))
  host = document.createElement('div')
  document.body.append(host)
  app = createApp(DailyOrderChart, {
    start: '',
    end: '',
    data: [
      { date: '2026-12-22', count: 1, sold: 0, canceled: 0, returned: 0 },
      { date: '2026-12-23', count: 2, sold: 1, canceled: 0, returned: 0 },
    ],
  })
  app.mount(host)
  await flush()
  const svg = host.querySelector('svg[role="img"]')!
  vi.spyOn(svg, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 800, 255))
  const canvas = host.querySelector('.daily-chart-canvas') as HTMLElement
  canvas.dispatchEvent(
    new PointerEvent('pointermove', { clientX: 758, clientY: 100, bubbles: true }),
  )
  await flush()
  expect(host.querySelector('[role="tooltip"]')!.textContent).toContain('2026/12/25')
  expect(
    host.querySelector('[role="tooltip"]')!.textContent?.replace(/\s/g, ''),
  ).toContain('订单总量0笔')
  expect(svg.textContent).toContain('12-25')
  canvas.focus()
  canvas.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))
  await flush()
  expect(host.querySelector('[role="tooltip"]')!.textContent).toContain('2026/12/24')
})

test('home time basis is a dropdown and cancellation and refusal have separate cards', async () => {
  const queries = await mountAnalytics()
  expect(host!.querySelector('.order-time-toggle')).toBeNull()
  const time = host!.querySelector('[aria-label="时间类型"]') as HTMLSelectElement
  choose(time, 'signed_at')
  await flush()
  expect(queries.at(-1)!.searchParams.get('time_field')).toBe('signed_at')
  const cards = [...host!.querySelectorAll('.dashboard-kpi')]
  expect(cards).toHaveLength(5)
  const canceled = cards.find(
    (card) => card.querySelector('.dashboard-kpi-label')?.textContent?.trim() === '已取消',
  )!
  const returned = cards.find(
    (card) => card.querySelector('.dashboard-kpi-label')?.textContent?.trim() === '拒收 / 退回',
  )!
  expect(canceled.querySelector('strong')!.textContent?.trim()).toMatch(/^0/)
  expect(returned.querySelector('strong')!.textContent?.trim()).toMatch(/^1/)
})

test('workflow comparison opens all-time order counts without confusing the default 30-day scope', async () => {
  const queries = await mountAnalytics(true)
  expect(host!.querySelector('.workflow-panel')!.textContent).toContain('当前筛选')
  expect(host!.querySelector('[aria-label="完成页对照，查看6笔订单"]')).not.toBeNull()
  const all = [...host!.querySelectorAll('.workflow-panel button')].find(
    (button) => button.textContent?.trim() === '按全部时间核对',
  ) as HTMLButtonElement
  all.click()
  await flush()
  expect(queries.at(-1)!.searchParams.has('date_from')).toBe(false)
  expect(queries.at(-1)!.searchParams.has('date_to')).toBe(false)
  expect(queries.at(-1)!.searchParams.get('store_id')).toBe('1')
  expect(host!.querySelector('.workflow-panel')!.textContent).toContain('全部时间')
  ;(host!.querySelector('[aria-label="完成页对照，查看36笔订单"]') as HTMLButtonElement).click()
  await flush()
  expect(document.querySelector('.workflow-drawer')).not.toBeNull()
  expect(document.querySelector('.workflow-scope')!.textContent).toContain('全部时间')
  expect((document.querySelector('[aria-label="状态对照分组"]') as HTMLSelectElement).value).toBe(
    'completed',
  )
})
