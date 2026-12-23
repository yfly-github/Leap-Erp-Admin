/** Preserve decimal digits returned by the financial backend when formatting. */
export function formatDecimalAmount(value: string, currency: string) {
  const match = value.match(/^(-?)(\d+)(?:\.(\d+))?$/)
  if (!match) return '—'
  const [, sign, whole, fraction = ''] = match
  const amount = BigInt(whole).toLocaleString('zh-CN')
  const decimals = fraction.padEnd(2, '0')
  const visible =
    decimals.length > 2 && /[1-9]/.test(decimals.slice(2))
      ? decimals.replace(/0+$/, '')
      : decimals.slice(0, 2)
  return `${currency} ${sign}${amount}.${visible}`
}
