import type { ReconciliationBucket } from '../types/reconciliation'
import type { PageQuery } from '../types/wb'
import { statusLabels, supplierLabels } from './labels'
import { settlementStatusOptions, netAmountOptions } from './orderFilterOptions'

export function inheritedOrderFilters(query: Partial<PageQuery>) {
  const labels: string[] = []
  if (query.search) labels.push('搜索：' + query.search)
  if (query.status) labels.push('WB 状态：' + (statusLabels[query.status] || query.status))
  if (query.supplier_status)
    labels.push('商家状态：' + (supplierLabels[query.supplier_status] || query.supplier_status))
  if (query.settlement_status)
    labels.push(
      '结算：' +
        (settlementStatusOptions.find((item) => item.value === query.settlement_status)?.label ||
          query.settlement_status),
    )
  if (query.net_filter) {
    const range =
      query.net_filter === 'range'
        ? (query.net_min ?? '不限') + ' — ' + (query.net_max ?? '不限')
        : netAmountOptions.find((item) => item.value === query.net_filter)?.label ||
          query.net_filter
    labels.push('扣费后金额：' + range + ' ' + (query.net_currency || 'CNY'))
  }
  return labels
}

// Sorting and pagination do not change which orders belong to the selected scope.
export function reconciliationScopeKey(query: Partial<PageQuery>) {
  const fields = [
    'store_id',
    'currency',
    'date_from',
    'date_to',
    'time_field',
    'status',
    'supplier_status',
    'search',
    'settlement_status',
    'net_filter',
    'net_currency',
    'net_min',
    'net_max',
  ] as const
  return JSON.stringify(fields.map((field) => query[field] ?? ''))
}

export function reconciliationScopeContext(bucket: ReconciliationBucket) {
  const contexts = {
    selected: {
      title: '当前范围收支合计',
      notice: '',
      help: '汇总当前订单筛选范围内已核算订单的全部分页收支，保留这些订单的跨月记账记录。按下单或签收时间归属订单，不是按记账日期筛选流水。',
    },
    outside: {
      title: '范围外收支合计',
      notice: '以下订单不属于当前筛选范围，其历史收支用于解释账户余额差额。',
      help: '仅汇总不符合当前订单时间或其他筛选条件的已关联订单。记账日期落在近7天，也不代表订单在近7天下单。此金额不计入上方所选订单核算。',
    },
    unmatched: {
      title: '未关联收支合计',
      notice: '以下流水尚未关联到本地订单，暂不能按下单或签收时间归入所选范围。',
      help: '这些流水保留在全店账本中用于核对账户余额；补齐订单关联前，不计入所选订单核算。',
    },
    uncomputed: {
      title: '待核算收支合计',
      notice: '以下订单符合当前筛选条件，但已有流水尚未纳入订单核算。',
      help: '这些流水用于核查待补全数据，不计入上方所选订单核算。缺少金额时不按零处理。',
    },
    ambiguous: {
      title: '待核对收支合计',
      notice: '以下流水的订单关联存在歧义，需要先核对关联关系。',
      help: '为避免重复计算，这些流水保留独立记录，尚未计入所选订单核算。',
    },
  }
  return contexts[bucket]
}
