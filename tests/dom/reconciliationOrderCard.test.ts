import { afterEach, expect, test } from 'vitest'
import { createApp, nextTick, type App } from 'vue'
import ReconciliationOrderCard from '../../src/views/analytics/components/ReconciliationOrderCard.vue'
import type { ReconciliationOrder, ReconciliationRecord } from '../../src/types/reconciliation'

let app: App | undefined
let host: HTMLDivElement | undefined
afterEach(() => {
  app?.unmount()
  host?.remove()
})
function record(row: string, net: string, operation: string): ReconciliationRecord {
  return {
    store_id: 1,
    report_id: '17123424',
    row_id: row,
    currency: 'CNY',
    accounting_date: '2026-12-20',
    operation,
    document_type: operation === '销售' ? '销售' : '',
    reason: null,
    items: [],
    order_id: 6420715253,
    wb_order_id: 6420715253,
    srid: 'test',
    ordered_at: '2026-12-04T00:00:00Z',
    article: 'SKU-test',
    payout_amount: operation === '销售' ? '76.42' : '0',
    fee_amount: operation === '销售' ? '0' : '19.40',
    net_amount: net,
    missing_fields: 0,
  }
}
const order: ReconciliationOrder = {
  wb_status: 'sold',
  supplier_status: 'complete',
  has_return_records: false,
  product: { title: '测试商品标题', photo: 'https://example.com/product.jpg' },
  key: '1:CNY:order:6420715253',
  store_id: 1,
  currency: 'CNY',
  order_id: 6420715253,
  wb_order_id: 6420715253,
  article: 'SKU-test',
  ordered_at: '2026-12-04T00:00:00Z',
  ambiguous: false,
  record_count: 2,
  accounting_from: '2026-12-20',
  accounting_to: '2026-12-20',
  missing_fields: 0,
  sales_amount: '76.42',
  refund_amount: '0',
  payout_amount: '76.42',
  fee_amount: '19.40',
  logistics_amount: '19.40',
  penalty_amount: '0',
  other_fee_amount: '0',
  net_amount: '57.02',
  records: [record('1628635983', '76.42', '销售'), record('1628635984', '-19.40', '配送')],
}
function mount(value: ReconciliationOrder) {
  host = document.createElement('div')
  document.body.append(host)
  app = createApp(ReconciliationOrderCard, { order: value })
  app.mount(host)
  return host
}
test('one order card shows its net while preserving both original rows and report receipts', () => {
  const view = mount(order)
  expect(view.querySelectorAll('.recon-order')).toHaveLength(1)
  expect(view.querySelector('.recon-order-value')!.textContent).toContain('CNY 57.02')
  expect(view.querySelector('.recon-order-heading')!.textContent).toContain('2 条收支明细')
  expect(view.querySelector('.recon-order-metrics')!.textContent).toContain('76.42')
  expect(view.querySelector('.recon-order-metrics .negative')!.textContent).toContain('-19.40')
  expect(view.querySelector('.recon-product-title')!.textContent).toBe('测试商品标题')
  expect(view.querySelector('.recon-order-photo img')!.getAttribute('src')).toBe(
    'https://example.com/product.jpg',
  )
  expect(view.querySelector('.recon-order-source-heading')!.textContent).toContain('收支明细')
  expect(view.querySelector('.recon-order-source-heading')!.textContent).toContain('2 条')
  expect(view.querySelectorAll('.recon-order-records .recon-record')).toHaveLength(2)
  expect(view.querySelector('.recon-order-records .recon-record-title')!.textContent).not.toContain(
    '6420715253',
  )
  expect(view.querySelector('.recon-order-records')!.textContent).toContain('1628635983')
  expect(view.querySelector('.recon-order-records')!.textContent).toContain('1628635984')
})
test('incomplete grouped amounts remain unknown instead of being displayed as zero', () => {
  const view = mount({
    ...order,
    missing_fields: 1,
    net_amount: null,
    sales_amount: null,
    refund_amount: null,
    logistics_amount: null,
    penalty_amount: null,
    other_fee_amount: null,
  })
  expect(view.querySelector('.recon-order-value')!.textContent).toContain('待补全')
  expect(view.querySelector('.recon-order-value')!.textContent).not.toContain('0.00')
  expect(view.querySelector('.recon-order-warning')!.textContent).toContain('暂不计算')
})

test('a broken product image falls back without losing the order title or amount', async () => {
  const view = mount(order)
  view.querySelector('img')!.dispatchEvent(new Event('error'))
  await nextTick()
  expect(view.querySelector('.recon-order-photo img')).toBeNull()
  expect(view.querySelector('[aria-label="暂无商品图片"]')).not.toBeNull()
  expect(view.querySelector('.recon-product-title')!.textContent).toBe('测试商品标题')
  expect(view.querySelector('.recon-order-value')!.textContent).toContain('57.02')
})
test('orders without synced products keep their article as a visible fallback', () => {
  const view = mount({ ...order, product: null })
  expect(view.querySelector('.recon-product-title')!.textContent).toBe('SKU-test')
  expect(view.querySelector('.recon-order-photo img')).toBeNull()
})

test.each([
  ['sold', 'complete', '已签收'],
  ['canceled', 'complete', '已取消'],
  ['canceled', 'cancel', '卖家取消'],
  ['declined_by_client', 'new', '买家取消'],
  ['canceled_by_client', 'complete', '买家拒收'],
  ['defect', 'complete', '瑕疵退回'],
  ['delivering_by_carrier', 'complete', '配送中'],
  ['waiting', 'complete', '待WB接收'],
])('order type uses WB %s and supplier %s instead of the net amount', (status, supplier, label) => {
  const view = mount({
    ...order,
    wb_status: status,
    supplier_status: supplier,
    net_amount: '-25.20',
  })
  expect(view.querySelector('.recon-order-number')!.textContent).toContain(label)
  expect(
    view.querySelector('.recon-order-types [aria-label="订单类型：' + label + '"]'),
  ).not.toBeNull()
  expect(view.querySelector('[aria-label="财务类型：含退货或退款记录"]')).toBeNull()
})
test('published return records can be shown alongside a signed order without rewriting its current state', () => {
  const view = mount({ ...order, has_return_records: true })
  expect(view.querySelector('[aria-label="订单类型：已签收"]')).not.toBeNull()
  expect(view.querySelector('[aria-label="财务类型：含退货或退款记录"]')).not.toBeNull()
})
test('unknown and ambiguous links never infer a completed order type from a positive amount', () => {
  const view = mount({
    ...order,
    order_id: null,
    wb_status: null,
    ambiguous: true,
    net_amount: '57.02',
  })
  expect(view.querySelector('.recon-order-types')!.textContent).toContain('关联待核对')
  expect(view.querySelector('.recon-order-types')!.textContent).not.toContain('已签收')
})

test('seller cancellation has a distinct color role and unknown cancellation is not attributed to a buyer', () => {
  const view = mount({ ...order, wb_status: 'canceled', supplier_status: 'cancel' })
  expect(
    view.querySelector('[aria-label="订单类型：卖家取消"]')!.classList.contains('seller'),
  ).toBe(true)
})
test('a general canceled code keeps its raw meaning without claiming the seller acted', () => {
  const view = mount({ ...order, wb_status: 'canceled', supplier_status: 'complete' })
  const badge = view.querySelector('[aria-label="订单类型：已取消"]')!
  expect(badge.classList.contains('seller')).toBe(false)
  expect(badge.getAttribute('title')).toContain('canceled')
  expect(view.querySelector('[aria-label="订单类型：买家取消"]')).toBeNull()
  expect(view.querySelector('[aria-label="订单类型：卖家取消"]')).toBeNull()
})

test('a canceled order without a posted penalty never promises an exemption or becomes buyer cancellation', () => {
  const view = mount({
    ...order,
    wb_status: 'canceled',
    supplier_status: 'complete',
    penalty_amount: '0',
    net_amount: '-19.40',
  })
  expect(view.querySelector('[aria-label="订单类型：已取消"]')).not.toBeNull()
  expect(view.querySelector('.recon-order-penalty-note')!.textContent).toContain('暂未记罚款')
  expect(view.querySelector('.recon-order-penalty-note')!.getAttribute('title')).toContain(
    '不代表免罚',
  )
  expect(view.querySelector('.recon-order-types')!.textContent).not.toContain('买家取消')
})
test('posted penalties and logistics are distinct deductions without being recalculated from the cancellation flag', () => {
  const view = mount({
    ...order,
    wb_status: 'canceled',
    supplier_status: 'cancel',
    sales_amount: '0',
    penalty_amount: '58.06',
    logistics_amount: '0',
    net_amount: '-58.06',
  })
  expect(view.querySelector('.recon-order-metrics')!.textContent).toContain('已记罚款')
  expect(view.querySelector('.recon-order-metrics .negative')!.textContent).toContain('-58.06')
  expect(view.querySelector('.recon-order-penalty-note')).toBeNull()
})

test.each([
  ['canceled', '取消未购买'],
  ['canceled_by_client', '买家拒收'],
])(
  'the same cancellation-delivery reason does not erase the difference between %s and client refusal',
  (status, expected) => {
    const detail = { ...record('1589341818', '-33.80', '配送'), reason: '取消时给客户' }
    const view = mount({
      ...order,
      order_id: status === 'canceled' ? 6096313812 : 6356161421,
      wb_status: status,
      supplier_status: 'complete',
      net_amount: '-33.80',
      sales_amount: '0',
      penalty_amount: '0',
      logistics_amount: '33.80',
      records: [detail],
    })
    expect(view.querySelector('[aria-label="订单类型：' + expected + '"]')).not.toBeNull()
    expect(view.querySelector('[aria-label="订单类型：卖家取消"]')).toBeNull()
    expect(view.querySelector('.recon-record-context')!.textContent).toContain(
      '取消未购买 · 发往买家',
    )
    expect(view.querySelector('.recon-record-context')!.textContent).toContain(
      'WB原文：取消时给客户',
    )
    expect(view.querySelector('.recon-order-value')!.textContent).toContain('-33.80')
  },
)
test('explicit seller-cancellation text in a report is evidence even without a supplier cancel flag', () => {
  const view = mount({
    ...order,
    wb_status: 'canceled',
    supplier_status: 'complete',
    records: [
      { ...record('1', '-58.06', '罚款及附加费用'), reason: 'FBS罚款：未完成订单（卖家取消）' },
    ],
  })
  expect(view.querySelector('[aria-label="订单类型：卖家取消"]')).not.toBeNull()
})
