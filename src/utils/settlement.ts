import type { SettlementState } from '../types/settlement'

export const settlementStateLabels: Record<SettlementState, string> = {
  ready: '已发布明细',
  fees_only: '仅已记费用',
  incomplete: '待补齐明细',
  syncing: '财务同步中',
}

export function settlementAmountTone(value: string | null) {
  if (value == null || /^-?0(?:\.0+)?$/.test(value)) return 'neutral'
  return value.startsWith('-') ? 'negative' : 'positive'
}
