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
  verification?: import('./finance').FinanceVerification | null
  sync_status?: import('./wb').JobStatus | null
  store_id: number
  store_name: string
  currency: string
  status: 'explained' | 'incomplete' | 'unexplained'
  selected_net: string
  selected_rows?: number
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
export interface ReconciliationRecordsMeta {
  unfiltered_total: number
  accounting_from: string | null
  accounting_to: string | null
  summary: {
    currency: string
    rows: number
    missing_fields: number
    payout_amount: string | null
    fee_amount: string | null
    net_amount: string | null
  }
}
export type ReconciliationPage = PageResult<ReconciliationRecord, ReconciliationRecordsMeta>
export type ReconciliationQuery = Partial<PageQuery> & {
  store_id: number
  currency: string
  bucket: ReconciliationBucket
  accounting_from?: string
  accounting_to?: string
}

export interface ReconciliationOrder {
  wb_status?: string | null
  supplier_status?: string | null
  has_return_records?: boolean
  product?: { title: string | null; photo: string | null } | null
  key: string
  store_id: number
  currency: string
  order_id: number | null
  wb_order_id: number | null
  article: string | null
  ordered_at: string | null
  ambiguous: boolean
  record_count: number
  accounting_from: string | null
  accounting_to: string | null
  missing_fields: number
  sales_amount: string | null
  refund_amount: string | null
  payout_amount: string | null
  fee_amount: string | null
  logistics_amount: string | null
  penalty_amount: string | null
  other_fee_amount: string | null
  net_amount: string | null
  records: ReconciliationRecord[]
}
export type ReconciliationOrderPage = PageResult<
  ReconciliationOrder,
  ReconciliationRecordsMeta & { group_count: number }
>
