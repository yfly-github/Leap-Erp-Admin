import type { OrderListMeta } from '../types/settlement'
import { queryString, request } from './request'
import type {
  Order,
  PageQuery,
  PageResult,
  Product,
  ResourceKind,
  Store,
  StoreInput,
  SyncJob,
  SyncMode,
} from '../types/wb'

export const fetchStores = () => request<Store[]>('/stores')

export function saveStore(input: StoreInput, id?: number) {
  return request<{ id: number }>(id ? `/stores/${id}` : '/stores', {
    method: id ? 'PUT' : 'POST',
    body: input,
  })
}

export function enqueueSync(storeId: number, kind: ResourceKind, mode: SyncMode) {
  return request<SyncJob>(`/stores/${storeId}/sync`, {
    method: 'POST',
    body: { kind, mode },
  })
}

export function fetchProducts(query: PageQuery, signal?: AbortSignal) {
  return request<PageResult<Product>>(`/products?${queryString(query)}`, { signal })
}

export function fetchOrders(query: PageQuery, signal?: AbortSignal) {
  return request<PageResult<Order, OrderListMeta>>(`/orders?${queryString(query)}`, { signal })
}

export function fetchJobs(storeId?: number, signal?: AbortSignal) {
  return request<SyncJob[]>(`/jobs?${queryString({ store_id: storeId })}`, { signal })
}

export function retryJob(id: number) {
  return request<SyncJob>(`/jobs/${id}/retry`, { method: 'POST' })
}

export function fetchOrderStatistics(
  query: Partial<import('../types/wb').PageQuery> & { timezone_offset: number },
  signal?: AbortSignal,
) {
  return request<import('../types/wb').OrderStatistics>(`/analytics/orders?${queryString(query)}`, {
    signal,
  })
}

export function fetchOrderHistory(storeId: number, orderId: number, signal?: AbortSignal) {
  return request<import('../types/wb').OrderHistory>(
    `/stores/${storeId}/orders/${orderId}/history`,
    { signal },
  )
}

export function fetchSyncSummary(storeId?: number, signal?: AbortSignal) {
  return request<import('../types/wb').StoreSyncSummary[]>(
    `/sync-summary?${queryString({ store_id: storeId })}`,
    { signal },
  )
}

export function fetchAccounts(storeId?: number, signal?: AbortSignal) {
  return request<import('../types/account').AccountSnapshot[]>(
    `/accounts?${queryString({ store_id: storeId })}`,
    { signal },
  )
}

export function refreshAccountBalance(storeId: number, signal?: AbortSignal) {
  return request<import('../types/account').AccountSnapshot>(`/stores/${storeId}/balance/refresh`, {
    method: 'POST',
    signal,
  })
}
