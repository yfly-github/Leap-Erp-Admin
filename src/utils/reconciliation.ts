import { formatDecimalAmount } from './finance'

export function isZeroAmount(value: string | null) {
  return value !== null && /^-?0+(?:\.0+)?$/.test(value)
}

export function signedReconciliationAmount(value: string | null, currency: string) {
  if (value === null) return '金额待补全'
  return value.startsWith('-')
    ? '− ' + formatDecimalAmount(value.slice(1), currency)
    : '+ ' + formatDecimalAmount(value, currency)
}
