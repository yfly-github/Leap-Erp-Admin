import type { Product } from './wb'

export type ProductAction = 'edit' | 'list' | 'delist' | 'recover'
export interface ProductSnapshot {
  card: Product
  card_status: 'active' | 'trash'
  revision: string
}
export interface ProductChanges {
  title?: string
  vendorCode?: string
  brand?: string
  description?: string
  dimensions?: { length: number; width: number; height: number; weightBrutto: number }
  characteristics?: { id: number; value: (string | number)[] }[]
}
export interface ProductStock {
  chrt_id: number
  amount: number
}
export interface ProductWarehouse {
  id: number
  name: string
}
export interface ProductValidation {
  items: { updated_at: string | null; messages: string[] }[]
  has_more: boolean
  note: string
}
