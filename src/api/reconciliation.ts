import { request, queryString } from './request'
import type { ReconciliationPage, ReconciliationQuery } from '../types/reconciliation'

export function fetchReconciliationRecords(query: ReconciliationQuery, signal?: AbortSignal) {
  return request<ReconciliationPage>(`/analytics/reconciliation/records?${queryString(query)}`, {
    signal,
  })
}
