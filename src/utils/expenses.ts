import type { ExpenseCurrency } from '../types/finance'

export const expenseMetrics = [
  { key: 'tax', label: '相关税额（参考）' },
  { key: 'logistics', label: '物流运费' },
  { key: 'penalty', label: '罚款' },
  { key: 'other', label: '其他费用' },
] as const satisfies readonly { key: keyof ExpenseCurrency['totals']; label: string }[]
