export interface FinanceVerification {
  state: 'matched' | 'evidence_pending' | 'reports_incomplete' | 'balance_pending'
  message: string
  checked_at: string
  report_date_from: string | null
  report_date_to: string | null
  balance_at: string | null
  balance_error: string | null
  next_balance_request_at: string | null
  groups: {
    currency: string
    report_net: string | null
    detail_net: string | null
    balance: string | null
    difference: string | null
    reports_complete: boolean
  }[]
}

export type ExpenseCategory = 'tax' | 'logistics' | 'penalty' | 'other' | 'commission' | 'reference'

export interface ExpenseItem {
  field: string
  label: string
  category: ExpenseCategory
  amount: string | null
  included_in_payout: boolean
  reference: boolean
  reported_rows?: number
  missing_rows?: number
}

export interface ExpenseCurrency {
  currency: string
  rows: number
  items: ExpenseItem[]
  totals: Record<'tax' | 'logistics' | 'penalty' | 'other', string | null>
}

export interface ExpenseSummary {
  matched: ExpenseCurrency[]
  unallocated: ExpenseCurrency[]
  unallocated_scope: string
  notes: string[]
}

export interface ExpenseQuery {
  store_id?: number
  date_from?: string
  date_to?: string
  timezone_offset?: number
}

export interface ExpenseLedger {
  currencies: ExpenseCurrency[]
  notes: string[]
  total: number
  page: number
  page_size: number
  items: {
    store_id: number
    report_id: string
    row_id: string
    currency: string
    accounting_date: string | null
    operation: string | null
    document_type: string | null
    reason: string | null
    items: ExpenseItem[]
  }[]
}
