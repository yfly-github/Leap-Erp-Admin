/** Preserve decimal digits returned by the financial backend when formatting. */
export function formatDecimalAmount(value: string | null | undefined, currency: string) {
  if (typeof value !== 'string') return '—'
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

/** Convert the report's signed deduction into its effect on the seller's funds. */
export function deductionImpact(value: string | null | undefined): string | null {
  if (value == null || !/^-?\d+(?:\.\d+)?$/.test(value)) return null
  if (/^-?0+(?:\.0+)?$/.test(value)) return '0'
  return value.startsWith('-') ? value.slice(1) : '-' + value
}
