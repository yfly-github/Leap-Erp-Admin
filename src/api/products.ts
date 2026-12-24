import { request } from './request'
import type { SyncJob } from '../types/wb'
import type {
  ProductSnapshot,
  ProductChanges,
  ProductStock,
  ProductWarehouse,
  ProductValidation,
} from '../types/products'

function productPath(storeId: number, nmId: number) {
  return `/stores/${storeId}/products/${nmId}`
}
export function fetchProductSnapshot(storeId: number, nmId: number, signal?: AbortSignal) {
  return request<ProductSnapshot>(productPath(storeId, nmId) + '/editor', { signal })
}
export function fetchProductWarehouses(storeId: number, nmId: number, signal?: AbortSignal) {
  return request<ProductWarehouse[]>(productPath(storeId, nmId) + '/warehouses', { signal })
}
export function fetchProductInventory(
  storeId: number,
  nmId: number,
  warehouseId: number,
  signal?: AbortSignal,
) {
  return request<{
    stocks: (Omit<ProductStock, 'amount'> & { amount: number | null })[]
    revision: string
  }>(productPath(storeId, nmId) + `/inventory?warehouse_id=${warehouseId}`, { signal })
}
export function submitProductEdit(
  storeId: number,
  nmId: number,
  body: { revision: string; request_id: string; changes: ProductChanges },
) {
  return request<SyncJob>(productPath(storeId, nmId) + '/edit', { method: 'POST', body })
}
export function submitProductAvailability(
  storeId: number,
  nmId: number,
  body: {
    revision: string
    request_id: string
    action: 'list' | 'delist'
    warehouse_id?: number
    stocks?: ProductStock[]
  },
) {
  return request<SyncJob>(productPath(storeId, nmId) + '/availability', { method: 'POST', body })
}
export function submitProductRecovery(
  storeId: number,
  nmId: number,
  body: { revision: string; request_id: string },
) {
  return request<SyncJob>(productPath(storeId, nmId) + '/recover', { method: 'POST', body })
}
export function fetchProductActions(storeId: number, nmId: number, signal?: AbortSignal) {
  return request<SyncJob[]>(productPath(storeId, nmId) + '/actions', { signal })
}
export function fetchProductValidation(storeId: number, nmId: number, signal?: AbortSignal) {
  return request<ProductValidation>(productPath(storeId, nmId) + '/validation-errors', { signal })
}
