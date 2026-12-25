import type { OrderReferenceAmount } from './orderAmounts'
import type { Reconciliation } from './reconciliation'
import type {
  SettlementCounts,
  SettlementStatusFilter,
  NetAmountFilter,
  NetAmountSort,
} from './settlement'
import type { OrderSettlement, NetSettlementSummary } from './settlement'
import type { ProductAction } from './products'
import type { ExpenseCurrency, ExpenseSummary } from './finance'

export type ApiDomain = 'wildberries.cn' | 'wildberries.ru'
export type ResourceKind = 'products' | 'orders' | 'finance' | 'ratings'
export type SyncMode = 'incremental' | 'full'
export type JobStatus = 'queued' | 'running' | 'success' | 'failed'

export interface SyncJob {
  finance_job_id?: number
  listed_records?: number | null
  refreshed_orders?: number | null
  phase?: string
  verification?: import('./finance').FinanceVerification | null
  source_comparison?: {
    reports: number
    details: number
    changed_records: number
    retired_records: number
  } | null
  range_from?: string | null
  range_to?: string | null
  product_id?: number
  outcome?: string | null
  completed?: string[]
  steps_total?: number
  id: number
  store_id: number
  kind: ResourceKind | 'product-write'
  mode: SyncMode | ProductAction
  status: JobStatus
  processed: number
  error: string | null
  created_at: string
  finished_at: string | null
}

export interface Store {
  id: number
  name: string
  enabled: boolean
  domain: ApiDomain
  authorized: boolean
  product_count: number
  order_count: number
  jobs: SyncJob[]
}

export interface StoreInput {
  name: string
  domain: ApiDomain
  enabled: boolean
  api_token: string | null
}

export interface PageQuery {
  comparison_group?: import('./orderWorkflow').OrderWorkflowKey

  settlement_status?: SettlementStatusFilter
  net_filter?: NetAmountFilter
  net_currency?: string
  net_min?: string
  net_max?: string
  net_sort?: NetAmountSort
  rating_min?: number
  rating_max?: number
  rating_status?: 'rated' | 'unrated' | ''
  price_min?: number
  price_max?: number
  currency?: string
  price_basis?: 'seller' | 'retail' | 'club'
  time_field?: 'ordered_at' | 'signed_at'
  date_from?: string
  date_to?: string
  supplier_status?: string
  store_id?: number
  page: number
  page_size: number
  search?: string
  status?: string
}

export interface PageResult<T, M = unknown> {
  meta?: M
  items: T[]
  total: number
  page: number
  page_size: number
}

export interface Product {
  rating?: ProductRating | null
  createdAt?: string
  updatedAt?: string
  video?: string
  pricing?: ProductPricing | null
  card_status: 'active' | 'trash'
  trashedAt?: string
  store_id: number
  nmID: number
  title: string
  vendorCode: string
  brand?: string
  subjectName?: string
  description?: string
  photos?: { big?: string; c246x328?: string; c516x688?: string; square?: string }[]
  sizes?: { chrtID: number; techSize: string; skus: string[] }[]
  dimensions?: { length?: number; width?: number; height?: number; weightBrutto?: number }
  characteristics?: { id: number; name: string; value: (string | number)[] }[]
  synced_at: string
}

export interface Order {
  settlement?: OrderSettlement
  expenses: ExpenseCurrency[]
  signed_at?: string | null
  product?: { title?: string; photo?: string }
  commerce?: OrderCommerce
  store_id: number
  id: number
  article: string
  nmId: number
  createdAt: string
  price: number | null
  currencyCode: number
  supplierStatus: string | null
  wbStatus: string | null
  trackNumber?: string
  warehouseId?: number
  skus?: string[]
  deliveryType?: string
  synced_at: string
}

export interface PriceSnapshot {
  retail_price: number | null
  seller_price: number | null
  currency: string | null
  seller_discount: number | null
  wb_price?: number | null
  wb_discount?: number | null
  club_price?: number | null
  club_discount?: number | null
}

export interface OrderCommerce {
  trade_events?: {
    saleID: string
    srid: string
    date?: string
    lastChangeDate?: string
    forPay?: number | string
    currencyIsoCode4217?: string
  }[]
  trade_summary?: { sale_events: number; return_events: number }
  trade_sync?: 'fresh' | 'unavailable'
  trade_fetched_at?: string | null
  fetched_at: string
  listing: PriceSnapshot | null
  order_report: PriceSnapshot | null
  stock: number | null
  warehouse_id: number
  notes: string[]
}

export interface OrderStatistics {
  workflow?: import('./orderWorkflow').OrderWorkflowSummary

  settlement_counts?: SettlementCounts
  finance: {
    reconciliation?: Reconciliation
    net_settlement?: NetSettlementSummary
    expenses: ExpenseSummary
    amounts: {
      currency: string
      rows: number
      sales_amount: string
      payout_amount: string
      refund_amount: string
    }[]
    sync: SyncJob[]
    scope: string
    payout_basis: string
  }
  summary: {
    total: number
    sold: number
    canceled: number
    seller_canceled?: number
    buyer_canceled?: number
    carrier_canceled?: number
    canceled_unknown?: number
    returned: number
    pending: number
    unknown: number
  }
  amounts: OrderReferenceAmount[]
  converted_amounts?: OrderReferenceAmount[]
  daily: {
    date: string | null
    count: number
    sold: number
    canceled: number
    seller_canceled?: number
    buyer_canceled?: number
    carrier_canceled?: number
    canceled_unknown?: number
    returned: number
  }[]
  distribution: { status: string; count: number }[]
  stores: {
    store_id: number
    name: string
    count: number
    sold: number
    canceled: number
    seller_canceled?: number
    buyer_canceled?: number
    carrier_canceled?: number
    canceled_unknown?: number
    returned: number
  }[]
  timezone_offset: number
}

export interface OrderHistory {
  order_id: number
  store_id: number
  current_wb_status: string | null
  current_supplier_status: string | null
  signed_at: string | null
  events: {
    key: string
    source: 'platform' | 'observed'
    code: string | null
    occurred_at: string | null
    observed_at: string
    data: {
      initial?: boolean
      from_wb_status?: string | null
      supplier_status?: string | null
    }
  }[]
}

export interface ProductPricing {
  currency: string
  synced_at: string
  discount: number | null
  retail_min: string | null
  retail_max: string | null
  seller_min: string | null
  seller_max: string | null
  club_min: string | null
  club_max: string | null
  sizes: {
    sizeID: number
    price: number
    discountedPrice: number
    clubDiscountedPrice?: number
    techSizeName?: string
  }[]
}

export interface ProductRating {
  score: string | null
  feedback_count: number | null
  period_start: string
  period_end: string
  synced_at: string
}

export interface SyncCheckpoint {
  latest: SyncJob | null
  last_success: SyncJob | null
}
export interface StoreSyncSummary {
  store_id: number
  store_name: string
  orders: SyncCheckpoint
  finance: SyncCheckpoint
}
