import type { ExpenseLedger } from './finance'
import type { PageQuery, PageResult } from './wb'

export type ReconciliationBucket = 'selected' | 'outside' | 'unmatched' | 'uncomputed' | 'ambiguous'
export interface ReconciliationCategory {
  key: ReconciliationBucket
  label: string
  rows: number
  order_references: number
  missing_fields: number
  payout_amount: string | null
  fee_amount: string | null
  logistics_amount: string | null
  penalty_amount: string | null
  other_fee_amount: string | null
  net_amount: string | null
}
export interface ReconciliationGroup {
  store_id: number
  store_name: string
  currency: string
  status: 'explained' | 'incomplete' | 'unexplained'
  selected_net: string
  account_balance: string | null
  balance_at: string | null
  balance_error: string | null
  difference: string | null
  ledger_net: string | null
  report_net: string | null
  unexplained_amount: string | null
  report_difference: string | null
  report_mismatched_count: number | null
  report_missing_count: number | null
  report_date_from: string | null
  report_date_to: string | null
  categories: ReconciliationCategory[]
}
export interface Reconciliation {
  groups: ReconciliationGroup[]
  scope: string
  notes: string[]
}
export type ReconciliationRecord = ExpenseLedger['items'][number] & {
  order_id: number | null
  wb_order_id: number | null
  srid: string | null
  ordered_at: string | null
  article: string | null
  payout_amount: string | null
  fee_amount: string | null
  net_amount: string | null
  missing_fields: number
}
export type ReconciliationPage = PageResult<ReconciliationRecord>
export type ReconciliationQuery = Partial<PageQuery> & {
  store_id: number
  currency: string
  bucket: ReconciliationBucket
}
