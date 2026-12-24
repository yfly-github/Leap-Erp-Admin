import type { Order } from '../types/wb'
import { serializeCsv } from './orderExport'
import { statusDescriptions, statusLabels, supplierLabels } from './labels'
import { formatDate } from './format'

const stateLabels: Record<string, string> = {
  pending: '待结算',
  calculated: '已计算',
  incomplete: '明细待补齐',
  syncing: '财务同步中',
  fees_only: '仅已记费用',
}

export function orderCsv(orders: Order[], storeName: (id: number) => string) {
  const rows: (string | number | null | undefined)[][] = [
    [
      '店铺',
      '订单编号',
      'WB商品编号',
      '商家编码',
      '商品名称',
      '下单时间',
      '签收时间',
      'WB订单状态',
      'WB状态码',
      'WB状态说明',
      '商家订单状态',
      '当前零售价',
      '当前商家折后价',
      '当前商品币种',
      'WB成交价',
      'WB成交价币种',
      '结算进度',
      '财务币种',
      '销售回款',
      '退款冲减',
      '退款后回款',
      '额外扣费合计',
      '扣费后金额（未扣采购成本）',
      '物流运费',
      '罚款',
      '其他费用',
      '参考税额（不重复扣除）',
      '财务说明',
      '订单同步时间',
    ],
  ]
  for (const order of orders) {
    const groups = order.settlement?.currencies
    for (const group of groups?.length ? groups : [undefined]) {
      const expense = order.expenses?.find((row) => row.currency === group?.currency)
      rows.push([
        storeName(order.store_id),
        order.id,
        order.nmId,
        order.article,
        order.product?.title,
        formatDate(order.createdAt),
        order.signed_at ? formatDate(order.signed_at) : '',
        statusLabels[order.wbStatus || ''] || order.wbStatus,
        order.wbStatus,
        statusDescriptions[order.wbStatus || ''],
        supplierLabels[order.supplierStatus || ''] || order.supplierStatus,
        order.commerce?.listing?.retail_price,
        order.commerce?.listing?.seller_price,
        order.commerce?.listing?.currency,
        order.commerce?.order_report?.wb_price,
        order.commerce?.order_report?.currency,
        stateLabels[order.settlement?.status || 'pending'],
        group?.currency,
        group?.sales_settlement,
        group?.return_settlement,
        group?.payout_amount,
        group?.fee_amount,
        group?.net_amount,
        expense?.totals.logistics,
        expense?.totals.penalty,
        expense?.totals.other,
        expense?.totals.tax,
        [...(group?.reasons || []), ...(order.settlement?.notes || [])].join('；'),
        formatDate(order.synced_at),
      ])
    }
  }
  return serializeCsv(rows)
}
