import type { ReconciliationOrder } from '../types/reconciliation'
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
  if (status === 'canceled' || order.supplier_status === 'cancel')
    return {
      label: '卖家取消',
      tone: 'seller',
      description: statusDescriptions.canceled!,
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
