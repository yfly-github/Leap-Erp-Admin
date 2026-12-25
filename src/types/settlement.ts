export type SettlementState = 'ready' | 'fees_only' | 'incomplete' | 'syncing'

export interface SettlementCurrency {
  currency: string
  rows: number
  state: SettlementState
  sales_settlement: string | null
  return_settlement: string | null
  payout_amount: string | null
  fee_amount: string | null
  net_amount: string | null
  reasons: string[]
  last_report_date: string | null
  synced_at: string | null
  fees: {
    field: string
    label: string
    category?: string
    amount: string | null
    missing_rows: number
  }[]
  included_fees?: {
    field: string
    label: string
    amount: string | null
    reported_rows: number
    missing_rows: number
  }[]
}
export interface OrderSettlement {
  pending_event?: 'sale_unbilled' | 'return_unbilled' | null
  status?: Exclude<SettlementStatusFilter, ''>
  currencies: SettlementCurrency[]
  sync_status: string | null
  notes: string[]
}
export interface NetSettlementSummary {
  calculated_orders: number
  pending_orders: number
  fees_only_orders: number
  notes: string[]
  amounts: {
    currency: string
    orders: number
    positive_orders: number
    negative_orders: number
    zero_orders: number
    sales_settlement: string
    return_settlement: string
    payout_amount: string
    fee_amount: string
    net_amount: string
    fee_categories?: { category: string; label: string; amount: string }[]
    fees?: { field: string; label: string; category: string; amount: string }[]
    included_categories?: {
      category: string
      label: string
      amount: string | null
      missing_rows: number
    }[]
    included_fees?: {
      field: string
      label: string
      amount: string | null
      reported_rows: number
      missing_rows: number
    }[]
  }[]
}

export type SettlementStatusFilter =
  '' | 'pending' | 'calculated' | 'incomplete' | 'syncing' | 'fees_only'
export type NetAmountFilter = '' | 'positive' | 'negative' | 'nonzero' | 'zero' | 'range'
export type NetAmountSort = 'newest' | 'net_asc' | 'net_desc'
export interface SettlementCounts {
  all: number
  pending: number
  calculated: number
  incomplete: number
  syncing: number
  fees_only: number
  positive: number
  negative: number
  nonzero: number
  zero: number
  currency: string
}
export interface OrderListMeta {
  settlement_counts: SettlementCounts
  net_settlement: NetSettlementSummary
  page_settlement: NetSettlementSummary
}
