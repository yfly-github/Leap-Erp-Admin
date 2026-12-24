import type { Order } from '../types/wb'
import type { OrderWorkflowGroup } from '../types/orderWorkflow'
import { statusLabels, supplierLabels } from './labels'
import { serializeCsv } from './orderExport'
import { formatDate } from './format'

export function workflowStatusLabel(status: string | null | undefined, supplier?: string | null) {
  if (status === 'canceled' && supplier === 'cancel') return '卖家取消'
  if (status === 'canceled_by_carrier' || supplier === 'cancel_carrier') return '承运商取消'
  if (status === 'waiting' && supplier === 'complete') return '已交运，WB待接收'
  return statusLabels[status || ''] || status || '状态未提供'
}
export function workflowSupplierLabel(status: string | null | undefined) {
  if (status === 'complete') return '已交运'
  return supplierLabels[status || ''] || status || '阶段未提供'
}
export function workflowStates(group: OrderWorkflowGroup) {
  const states = new Map<
    string | null,
    { status: string | null; count: number; suppliers: string[] }
  >()
  for (const row of group.states) {
    const state = states.get(row.wb_status) || { status: row.wb_status, count: 0, suppliers: [] }
    state.count += row.count
    state.suppliers.push(workflowSupplierLabel(row.supplier_status) + ' ' + row.count)
    states.set(row.wb_status, state)
  }
  return [...states.values()].sort((a, b) => b.count - a.count)
}
export function workflowOrderCsv(orders: Order[], storeName: (id: number) => string) {
  return serializeCsv([
    [
      '店铺',
      '订单编号',
      'WB商品编号',
      '商品名称',
      '商家编码',
      '下单时间',
      '签收时间',
      'WB状态',
      'WB原始状态码',
      '商家阶段',
      '商家原始状态码',
      '订单同步时间',
    ],
    ...orders.map((order) => [
      storeName(order.store_id),
      order.id,
      order.nmId,
      order.product?.title,
      order.article,
      formatDate(order.createdAt),
      order.signed_at ? formatDate(order.signed_at) : '',
      workflowStatusLabel(order.wbStatus, order.supplierStatus),
      order.wbStatus,
      workflowSupplierLabel(order.supplierStatus),
      order.supplierStatus,
      formatDate(order.synced_at),
    ]),
  ])
}
