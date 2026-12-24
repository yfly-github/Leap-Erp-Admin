import { formatDecimalAmount } from './finance'
import type { OrderReferenceAmount } from '../types/orderAmounts'

const currencies: Record<number, string> = {
  156: 'CNY',
  643: 'RUB',
  840: 'USD',
  398: 'KZT',
  933: 'BYN',
}
export function formatReferenceAmount(value: number | null, code: number | null) {
  if (value == null || !Number.isSafeInteger(value) || code == null) return '未获取'
  const minor = BigInt(value)
  const absolute = minor < 0n ? -minor : minor
  const decimal =
    (minor < 0n ? '-' : '') + absolute / 100n + '.' + String(absolute % 100n).padStart(2, '0')
  return formatDecimalAmount(decimal, currencies[code] || '币种 ' + code)
}

const statuses = [
  { key: 'sold', label: '已签收' },
  { key: 'pending', label: '未签收' },
  { key: 'canceled', label: '已取消' },
  { key: 'returned', label: '拒收 / 退回' },
  { key: 'unknown', label: '状态未知' },
] as const

export function referenceStatusRows(row: OrderReferenceAmount) {
  return statuses
    .map(({ key, label }) => ({
      key,
      label,
      count: row[`${key}_count`],
      priced: row[`${key}_priced_count`],
      amount: row[`${key}_amount_minor`],
    }))
    .filter((item) => item.count > 0)
}
