import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { createServer, type ViteDevServer } from 'vite'
import { createSSRApp, h } from 'vue'
import { renderToString } from '@vue/server-renderer'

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
async function render(name: string, props: object) {
  const module = await server.ssrLoadModule('/src/views/analytics/components/' + name + '.vue')
  return renderToString(createSSRApp({ render: () => h(module.default, props) }))
}

test('official balance and withdrawable zero are displayed independently of order net', async () => {
  const html = await render('AccountBalancePanel', {
    loading: false,
    error: '',
    accounts: [
      {
        store_id: 1,
        store_name: '测试店铺',
        balance: { currency: 'CNY', current: '954.43', for_withdraw: '0.00' },
        fetched_at: '2026-12-24T06:52:31Z',
        error: null,
        reports: {
          amounts: [
            {
              currency: 'CNY',
              report_count: 25,
              report_net: '954.43',
              difference: '0',
              missing_reports: 0,
              mismatched_reports: 0,
            },
          ],
        },
      },
    ],
  })
  assert.match(html, /954\.43/)
  assert.match(html, /CNY 0\.00/)
  assert.doesNotMatch(html, /95,443|764\.83/)
  assert.match(html, /金额一致/)
})

test('missing balance remains unknown and report mismatches remain visible', async () => {
  const html = await render('AccountBalancePanel', {
    loading: false,
    error: '',
    accounts: [
      {
        store_id: 1,
        store_name: '测试店铺',
        balance: null,
        fetched_at: null,
        error: '缺少权限',
        reports: {
          amounts: [
            {
              currency: 'CNY',
              report_count: 1,
              report_net: '100',
              difference: '-25.20',
              missing_reports: 0,
              mismatched_reports: 1,
            },
          ],
        },
      },
    ],
  })
  assert.match(html, /尚未获取/)
  assert.match(html, /明细存在差额/)
  assert.match(html, /缺少权限/)
  assert.doesNotMatch(html, /account-balance[^>]*>[^<]*0\.00/)
})

test('selected-order finances keep net and report payout scopes separate', async () => {
  const html = await render('FinancialOverview', {
    finance: {
      amounts: [
        {
          currency: 'CNY',
          rows: 43,
          sales_amount: '1255.85',
          payout_amount: '1242.39',
          refund_amount: '0',
        },
      ],
      sync: [{ status: 'success' }],
      net_settlement: {
        calculated_orders: 26,
        pending_orders: 16,
        fees_only_orders: 9,
        amounts: [
          { currency: 'CNY', net_amount: '764.83', payout_amount: '1242.39', fee_amount: '477.56' },
        ],
      },
    },
  })
  assert.match(html, /764\.83/)
  assert.match(html, /1,242\.39/)
  assert.match(html, /477\.56/)
  assert.match(html, /未扣采购成本/)
  assert.doesNotMatch(html, /954\.43/)
  const unknown = await render('FinancialOverview', {})
  assert.match(unknown, /尚无可匹配/)
  assert.doesNotMatch(unknown, /CNY 0\.00/)
})

test('reconciliation explains a filtered difference without pretending the amounts are equal', async () => {
  const group = {
    store_id: 1,
    store_name: '测试店铺',
    currency: 'CNY',
    status: 'explained',
    selected_net: '764.83',
    account_balance: '954.43',
    difference: '189.60',
    unexplained_amount: '0',
    balance_at: '2026-12-24T07:00:00Z',
    categories: [
      {
        key: 'outside',
        label: '筛选范围外订单收支',
        order_references: 7,
        net_amount: '189.60',
      },
    ],
  }
  const html = await render('BalanceReconciliation', { data: { groups: [group] }, loading: false })
  assert.match(html, /差额已解释/)
  assert.match(html, /764\.83/)
  assert.match(html, /189\.60/)
  assert.match(html, /954\.43/)
  assert.match(html, /对账明细/)
  assert.doesNotMatch(html, /账面已对平/)
  const full = await render('BalanceReconciliation', {
    data: { groups: [{ ...group, selected_net: '954.43', difference: '0', categories: [] }] },
    loading: false,
  })
  assert.match(full, /账面已对平/)
  const unknown = await render('BalanceReconciliation', {
    data: { groups: [{ ...group, status: 'incomplete', unexplained_amount: null }] },
    loading: false,
  })
  assert.match(unknown, /数据待补全/)
  assert.match(unknown, /暂不可计算/)
  assert.doesNotMatch(unknown, /账面已对平/)
})

test('reconciliation amount helpers preserve signs and do not confuse unknown and zero', async () => {
  const { isZeroAmount, signedReconciliationAmount } = await server.ssrLoadModule(
    '/src/utils/reconciliation.ts',
  )
  for (const value of ['0', '0.000000', '-0.00']) assert.equal(isZeroAmount(value), true)
  for (const value of [null, '10', '-0.01', '010']) assert.equal(isZeroAmount(value), false)
  assert.equal(signedReconciliationAmount(null, 'CNY'), '金额待补全')
  assert.equal(signedReconciliationAmount('-62.68', 'CNY'), '− CNY 62.68')
  assert.equal(signedReconciliationAmount('318.28', 'CNY'), '+ CNY 318.28')
})
