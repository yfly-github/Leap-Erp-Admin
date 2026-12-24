/** Interpret known logistics descriptions without treating a route as a cancellation actor. */
const cancellationDelivery = new Map([
  ['取消时给客户', '取消未购买 · 发往买家'],
  ['к клиенту при отмене', '取消未购买 · 发往买家'],
  ['取消时来自客户', '取消未购买 · 买家方向退回'],
  ['от клиента при отмене', '取消未购买 · 买家方向退回'],
])
const sellerCancellationReasons = new Set(['FBS罚款：未完成订单（卖家取消）'])

export function financialReasonInfo(reason: string | null | undefined) {
  const raw = reason?.trim()
  if (!raw) return null
  const label = cancellationDelivery.get(raw.toLowerCase())
  if (!label) return null
  return {
    label,
    kind: 'cancellation_delivery' as const,
    description: '这是取消未购买订单的物流费用类型与运输方向，不表示是谁操作取消，也不是罚款原因。',
  }
}
export function explicitlyReportsSellerCancellation(reason: string | null | undefined) {
  return sellerCancellationReasons.has(reason?.trim() || '')
}
