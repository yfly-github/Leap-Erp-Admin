export type OrderWorkflowKey = 'new' | 'assembling' | 'delivering' | 'completed' | 'unknown'
export interface OrderWorkflowGroup {
  key: OrderWorkflowKey
  label: string
  count: number
  rule: string
  states: { supplier_status: string | null; wb_status: string | null; count: number }[]
}
export interface OrderWorkflowSummary {
  basis: 'api_status_inference'
  total: number
  groups: OrderWorkflowGroup[]
  oldest_snapshot_at: string | null
  note: string
  source: string
}
