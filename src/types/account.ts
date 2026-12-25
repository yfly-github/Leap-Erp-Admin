export interface AccountSnapshot {
  refresh_state?: 'refreshed' | 'limited' | 'failed'
  store_id: number
  store_name: string
  balance: {
    currency: string
    current: string
    for_withdraw: string
    unit_divisor: string
  } | null
  fetched_at: string | null
  next_request_at: string | null
  error: string | null
  reports: {
    date_from: string | null
    date_to: string | null
    synced_at: string | null
    amounts: {
      currency: string
      report_count: number
      report_net: string
      payout_total: string | null
      logistics_total: string | null
      penalty_total: string | null
      detail_net: string | null
      difference: string | null
      orphan_reports?: number
      missing_reports: number
      mismatched_reports: number
    }[]
  }
}
