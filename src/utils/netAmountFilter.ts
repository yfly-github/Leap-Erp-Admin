function boundary(raw: string) {
  const value = raw.trim()
  if (!value) return undefined
  const match = value.match(/^(-?)(\d*)(?:\.(\d{0,6}))?$/)
  if (!match || !(match[2] || match[3])) throw new Error('金额请输入有效数字，最多保留 6 位小数')
  const [, sign, integer, fraction = ''] = match
  const whole = (integer || '0').replace(/^0+(?=\d)/, '')
  if (whole.length > 18) throw new Error('金额整数部分最多 18 位')
  const scaled = (BigInt(whole) * 1000000n + BigInt(fraction.padEnd(6, '0'))) * (sign ? -1n : 1n)
  const decimals = fraction.replace(/0+$/, '')
  const normalized = (scaled < 0n ? '-' : '') + whole + (decimals ? '.' + decimals : '')
  return { value: normalized, scaled }
}

export function netAmountRange(minimum: string, maximum: string) {
  const min = boundary(minimum)
  const max = boundary(maximum)
  if (!min && !max) throw new Error('请至少填写最低或最高金额')
  if (min && max && min.scaled > max.scaled) throw new Error('最低金额不能高于最高金额')
  return { net_min: min?.value, net_max: max?.value }
}
