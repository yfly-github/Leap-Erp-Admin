import type { ReconciliationOrder } from '../types/reconciliation'
import { financialReasonInfo, explicitlyReportsSellerCancellation } from './financialReason'
import { statusLabels, statusDescriptions } from './labels'

type TypeLabel = {
  label: string
  tone: 'positive' | 'neutral' | 'warning' | 'seller'
  description: string
}
export function reconciliationOrderType(order: ReconciliationOrder): TypeLabel {
  if (order.ambiguous)
    return {
      label: '关联待核对',
      tone: 'warning',
      description: '存在多个可能关联的订单，尚不能确认当前订单类型。',
    }
  if (order.order_id === null)
    return {
      label: '未关联订单',
      tone: 'neutral',
      description: '尚未匹配到本地订单，保留财务记录，不推断订单类型。',
    }
  const status = order.wb_status
  if (status === 'sold')
    return {
      label: '已签收',
      tone: 'positive',
      description: '当前WB状态 sold，买家已签收；不等同于财务结算或无退款。',
    }
  if (status === 'canceled_by_client')
    return {
      label: '买家拒收',
      tone: 'warning',
      description: statusDescriptions.canceled_by_client!,
    }
  if (status === 'defect')
    return {
      label: '瑕疵退回',
      tone: 'warning',
      description: 'WB状态 defect，平台标记为瑕疵处理；不表示已确认退回仓库或已退款。',
    }
  if (status === 'declined_by_client')
    return {
      label: '买家取消',
      tone: 'neutral',
      description: statusDescriptions.declined_by_client!,
    }
  if (status === 'canceled_by_carrier' || order.supplier_status === 'cancel_carrier')
    return {
      label: '承运商取消',
      tone: 'neutral',
      description: 'WB或商家阶段明确标记为承运商取消。',
    }
  const sellerReason = order.records.find((row) => explicitlyReportsSellerCancellation(row.reason))
  if (order.supplier_status === 'cancel' || (status === 'canceled' && sellerReason))
    return {
      label: '卖家取消',
      tone: 'seller',
      description:
        (sellerReason
          ? '财务报表明确记载：' + sellerReason.reason
          : '商家阶段 supplierStatus=cancel。') +
        '这是平台的取消处理标记，不等于确认由卖家手动操作；是否逾期自动取消仍以平台原因和事件记录为准。罚款金额单独按财务记录核对。',
    }
  if (status === 'canceled') {
    const cancellationDelivery = order.records.some((row) => financialReasonInfo(row.reason))
    return {
      label: cancellationDelivery ? '取消未购买' : '已取消',
      tone: 'neutral',
      description:
        '当前原始状态 wbStatus=canceled；WB通用接口文档将其列为卖家取消，但本单商家阶段为' +
        (order.supplier_status || '未提供') +
        '，没有明确的取消操作事件。' +
        (cancellationDelivery
          ? '报表记载的是取消未购买时的物流费用，不能据运输方向确认发起方。'
          : '') +
        '此处保留已取消事实，不认定为买家主动取消或卖家手动取消。',
    }
  }
  if (!status)
    return {
      label: '状态待同步',
      tone: 'neutral',
      description: '尚无可用的WB订单状态，不依据收支金额推断签收、退货或取消。',
    }
  const label =
    status === 'waiting' && order.supplier_status === 'complete'
      ? '待WB接收'
      : statusLabels[status] || '其他状态'
  return {
    label,
    tone: 'neutral',
    description: '当前WB原始状态：' + status + '；不等同于已签收或结算。',
  }
}
