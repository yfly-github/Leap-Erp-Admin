import type { NetAmountFilter } from '../types/settlement'

export const settlementStatusOptions = [
  { value: '', label: '全部结算进度', count: 'all' },
  { value: 'pending', label: '待结算', count: 'pending' },
  { value: 'calculated', label: '已计算', count: 'calculated' },
  { value: 'incomplete', label: '明细待补齐', count: 'incomplete' },
  { value: 'syncing', label: '财务同步中', count: 'syncing' },
  { value: 'fees_only', label: '仅已记费用', count: 'fees_only' },
] as const

export const netAmountOptions: {
  value: NetAmountFilter
  label: string
  count?: 'all' | 'positive' | 'negative' | 'nonzero' | 'zero'
}[] = [
  { value: '', label: '全部金额', count: 'all' },
  { value: 'positive', label: '大于 0', count: 'positive' },
  { value: 'negative', label: '小于 0', count: 'negative' },
  { value: 'nonzero', label: '不等于 0', count: 'nonzero' },
  { value: 'zero', label: '等于 0', count: 'zero' },
  { value: 'range', label: '自定义区间' },
]

export const netSortOptions = [
  { value: 'newest', label: '最新订单' },
  { value: 'net_desc', label: '扣费后金额从高到低' },
  { value: 'net_asc', label: '扣费后金额从低到高' },
] as const
