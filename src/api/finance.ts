import { queryString, request } from './request'
import type { ExpenseLedger, ExpenseQuery } from '../types/finance'

export function fetchOrderExpenses(
  storeId: number,
  orderId: number,
  page: number,
  signal?: AbortSignal,
) {
  return request<ExpenseLedger>(
    `/stores/${storeId}/orders/${orderId}/expenses?${queryString({ page, page_size: 20 })}`,
    { signal },
  )
}

export function fetchUnallocatedExpenses(query: ExpenseQuery, page: number, signal?: AbortSignal) {
  return request<ExpenseLedger>(
    `/analytics/expenses/unallocated?${queryString({ ...query, page, page_size: 20 })}`,
    { signal },
  )
}

export function fetchOrderSettlement(storeId: number, orderId: number, signal?: AbortSignal) {
  return request<import('../types/settlement').OrderSettlement>(
    `/stores/${storeId}/orders/${orderId}/settlement`,
    { signal },
  )
}
