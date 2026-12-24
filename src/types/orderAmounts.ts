/** WB order reference prices in minor units, grouped by currency and current status. */
export interface OrderReferenceAmount {
  currency_code: number | null
  count: number
  priced_count: number
  amount_minor: number | null
  sold_count: number
  sold_priced_count: number
  sold_amount_minor: number | null
  pending_count: number
  pending_priced_count: number
  pending_amount_minor: number | null
  canceled_count: number
  canceled_priced_count: number
  canceled_amount_minor: number | null
  returned_count: number
  returned_priced_count: number
  returned_amount_minor: number | null
  unknown_count: number
  unknown_priced_count: number
  unknown_amount_minor: number | null
}
