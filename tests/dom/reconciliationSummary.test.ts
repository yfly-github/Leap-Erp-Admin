import { afterEach, expect, test } from 'vitest'
import { createApp, type App } from 'vue'
import ReconciliationRecordSummary from '../../src/views/analytics/components/ReconciliationRecordSummary.vue'

let app: App | undefined
let host: HTMLDivElement | undefined
afterEach(() => {
  app?.unmount()
  host?.remove()
})
test('order counts and financial detail counts use different units without repeating the overview net', () => {
  host = document.createElement('div')
  document.body.append(host)
  app = createApp(ReconciliationRecordSummary, {
    label: '收支构成',
    showNet: false,
    meta: {
      group_count: 2,
      unfiltered_total: 4,
      accounting_from: null,
      accounting_to: null,
      summary: {
        currency: 'CNY',
        rows: 4,
        missing_fields: 0,
        payout_amount: '113.59',
        fee_amount: '27.20',
        net_amount: '86.39',
      },
    },
  })
  app.mount(host)
  expect(host.querySelector('.recon-record-count')!.textContent?.replace(/\s+/g, ' ').trim()).toBe(
    '2 笔订单 · 4 条收支明细',
  )
  expect(host.textContent).toContain('113.59')
  expect(host.querySelector('.negative')!.textContent).toContain('-27.20')
  expect(host.textContent).not.toContain('86.39')
  expect(host.textContent).not.toContain('笔流水')
})
