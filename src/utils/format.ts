import type { Order } from '../types/wb'

export function formatDate(value?: string | null) {
  return value ? new Date(value).toLocaleString('zh-CN', { hour12: false }) : '—'
}

export function formatMoney(order: Order) {
  if (order.price == null) return '—'

  const currencies: Record<number, string> = {
    643: 'RUB',
    156: 'CNY',
    840: 'USD',
    398: 'KZT',
    933: 'BYN',
  }
  const currency = currencies[order.currencyCode]

  return currency
    ? new Intl.NumberFormat('zh-CN', { style: 'currency', currency }).format(order.price / 100)
    : `${(order.price / 100).toFixed(2)} (${order.currencyCode || '未知币种'})`
}
