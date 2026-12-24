import { request, queryString } from './request'
import type {
  ReconciliationPage,
  ReconciliationOrderPage,
  ReconciliationQuery,
} from '../types/reconciliation'

export function fetchReconciliationRecords(query: ReconciliationQuery, signal?: AbortSignal) {
  return request<ReconciliationPage>(`/analytics/reconciliation/records?${queryString(query)}`, {
    signal,
  })
}

export function fetchReconciliationOrders(query: ReconciliationQuery, signal?: AbortSignal) {
  return request<ReconciliationOrderPage>(
    `/analytics/reconciliation/records?${queryString({ ...query, view: 'orders' })}`,
    { signal },
  )
}
