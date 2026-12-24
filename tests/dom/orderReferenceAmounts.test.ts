import { afterEach, expect, test } from 'vitest'
import { createApp, nextTick, type App } from 'vue'
import OrderAmounts from '../../src/views/analytics/components/OrderAmounts.vue'

let app: App | undefined
let host: HTMLDivElement | undefined
afterEach(() => {
  app?.unmount()
  host?.remove()
})
const original = {
  currency_code: 643,
  count: 49,
  priced_count: 49,
  amount_minor: 5066300,
  sold_count: 21,
  sold_priced_count: 21,
  sold_amount_minor: 2130600,
  pending_count: 16,
  pending_priced_count: 16,
  pending_amount_minor: 1687000,
  canceled_count: 11,
  canceled_priced_count: 11,
  canceled_amount_minor: 1166600,
  returned_count: 1,
  returned_priced_count: 1,
  returned_amount_minor: 82100,
  unknown_count: 0,
  unknown_priced_count: 0,
  unknown_amount_minor: 0,
}
const converted = {
  ...original,
  currency_code: 156,
  amount_minor: 390794,
  sold_amount_minor: 164300,
  pending_amount_minor: 129882,
  canceled_amount_minor: 90243,
  returned_amount_minor: 6369,
}
function mount(props: object) {
  host = document.createElement('div')
  document.body.append(host)
  app = createApp(OrderAmounts, props)
  app.mount(host)
  return host
}
test('reference prices default to WB seller currency, show canceled orders separately and retain original prices', async () => {
  const view = mount({ amounts: [original], convertedAmounts: [converted] })
  expect(view.textContent).toContain('下单参考金额')
  expect(view.querySelector('strong')?.textContent).toBe('CNY 3,907.94')
  expect(view.querySelector('[data-status="sold"]')?.textContent).toContain('1,643.00')
  expect(view.querySelector('[data-status="pending"]')?.textContent).toContain('1,298.82')
  expect(view.querySelector('[data-status="canceled"]')?.textContent).toContain('902.43')
  expect(view.querySelector('[data-status="returned"]')?.textContent).toContain('63.69')
  expect(view.querySelector('[title]')?.getAttribute('title')).toContain('不代表结算收入或账户余额')
  const basis = view.querySelector('select')!
  basis.value = 'original'
  basis.dispatchEvent(new Event('change', { bubbles: true }))
  await nextTick()
  expect(view.querySelector('strong')?.textContent).toBe('RUB 50,663.00')
  expect(view.querySelector('[data-status="canceled"]')?.textContent).toContain('11,666.00')
})
test('missing seller prices remain unknown and currencies are never added together', () => {
  const view = mount({
    amounts: [original],
    convertedAmounts: [
      {
        ...converted,
        count: 2,
        priced_count: 1,
        amount_minor: 777,
        sold_count: 2,
        sold_priced_count: 1,
        sold_amount_minor: 777,
        pending_count: 0,
        pending_amount_minor: 0,
        canceled_count: 0,
        returned_count: 0,
        returned_amount_minor: 0,
        canceled_amount_minor: 0,
      },
      {
        ...converted,
        currency_code: 840,
        count: 1,
        priced_count: 1,
        amount_minor: 125,
        sold_count: 1,
        sold_priced_count: 1,
        sold_amount_minor: 125,
        pending_count: 0,
        canceled_count: 0,
        returned_count: 0,
        returned_amount_minor: 0,
      },
      {
        ...converted,
        currency_code: 398,
        count: 1,
        priced_count: 0,
        amount_minor: null,
        sold_count: 1,
        sold_priced_count: 0,
        sold_amount_minor: null,
        pending_count: 0,
        canceled_count: 0,
        returned_count: 0,
        returned_amount_minor: 0,
      },
      { ...converted, currency_code: null, count: 1, priced_count: 0, amount_minor: null },
    ],
  })
  expect([...view.querySelectorAll('strong')].map((el) => el.textContent)).toEqual([
    'CNY 7.77',
    'USD 1.25',
    '未获取',
  ])
  expect(view.textContent).toContain('已知合计')
  expect(view.textContent).toContain('1 笔缺少价格')
  expect(view.textContent).toContain('1 笔缺少币种')
  expect(view.textContent).not.toContain('0.00')
  expect(view.textContent).not.toContain('CNY 9.02')
})
test('missing converted data never silently falls back to the RUB total', () => {
  const view = mount({ amounts: [original], convertedAmounts: [] })
  expect(view.textContent).toContain('尚未获取店铺币种金额')
  expect(view.textContent).not.toContain('50,663')
})
