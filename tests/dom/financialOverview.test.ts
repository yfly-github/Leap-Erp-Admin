import { afterEach, expect, test } from 'vitest'
import { createApp, nextTick, type App } from 'vue'
import FinancialOverview from '../../src/views/analytics/components/FinancialOverview.vue'
import type { OrderStatistics } from '../../src/types/wb'

let app: App | undefined
let host: HTMLDivElement | undefined
afterEach(() => {
  app?.unmount()
  host?.remove()
})

test('statistics panel remains usable with a settlement response lacking the new fee breakdown', async () => {
  const finance = {
    amounts: [],
    sync: [],
    net_settlement: {
      calculated_orders: 1,
      pending_orders: 0,
      fees_only_orders: 0,
      notes: [],
      amounts: [
        {
          currency: 'CNY',
          orders: 1,
          positive_orders: 1,
          negative_orders: 0,
          zero_orders: 0,
          sales_settlement: '100',
          return_settlement: '0',
          payout_amount: '100',
          fee_amount: '10',
          net_amount: '90',
        },
      ],
    },
  } as unknown as OrderStatistics['finance']
  host = document.createElement('div')
  document.body.append(host)
  const errors: Error[] = []
  app = createApp(FinancialOverview, { finance })
  app.config.errorHandler = (error) => errors.push(error as Error)
  app.mount(host)
  await nextTick()
  expect(errors).toEqual([])
  expect(host.textContent).toContain('CNY 90.00')
})

test('keeps one collapsed breakdown with charges, commission and tax', async () => {
  const finance = {
    amounts: [],
    sync: [],
    net_settlement: {
      calculated_orders: 1,
      pending_orders: 0,
      fees_only_orders: 0,
      notes: [],
      amounts: [
        {
          currency: 'CNY',
          orders: 1,
          positive_orders: 1,
          negative_orders: 0,
          zero_orders: 0,
          sales_settlement: '100',
          return_settlement: '0',
          payout_amount: '100',
          fee_amount: '8',
          net_amount: '92',
          fees: [
            { field: 'deliveryService', label: '物流运费', category: 'logistics', amount: '5' },
            { field: 'penalty', label: '罚款', category: 'penalty', amount: '2' },
            { field: 'deduction', label: '其他扣款', category: 'other', amount: '1' },
          ],
          included_fees: [
            {
              field: 'vw',
              label: 'WB实际佣金（不含税）',
              amount: '-4',
              reported_rows: 1,
              missing_rows: 0,
            },
            {
              field: 'vwNds',
              label: 'WB 报表佣金税额',
              amount: '-0.8',
              reported_rows: 1,
              missing_rows: 0,
            },
          ],
        },
      ],
    },
  } as unknown as OrderStatistics['finance']
  host = document.createElement('div')
  document.body.append(host)
  app = createApp(FinancialOverview, { finance })
  app.mount(host)
  await nextTick()
  const breakdown = host.querySelector('.financial-breakdown-details') as HTMLDetailsElement
  expect(breakdown.open).toBe(false)
  expect(host.querySelector('.financial-fee-categories')).toBeNull()
  expect(host.querySelector('.financial-included-categories')).toBeNull()
  expect(host.querySelector('.financial-progress')).toBeNull()
  expect(host.querySelector('.financial-metric-row')).toBeNull()
  expect(breakdown.querySelector('summary')?.textContent).toContain('查看费用组成')
  breakdown.open = true
  expect(breakdown.textContent).toContain('CNY -5.00')
  expect(breakdown.textContent).toContain('CNY -2.00')
  expect(breakdown.textContent).toContain('CNY -4.00')
  expect(breakdown.textContent).toContain('CNY -0.80')
  expect(host.querySelector('.financial-result')?.textContent).toContain('CNY 92.00')
  expect(host.querySelector('.financial-fee-share')?.textContent).toContain('8.0%')
  expect(host.querySelector('.financial-fee-share')?.textContent).toContain('另扣费用占回款')
})
