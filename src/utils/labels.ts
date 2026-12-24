import type { JobStatus } from '../types/wb'

export const jobLabels: Record<JobStatus, string> = {
  queued: '等待同步',
  running: '同步中',
  success: '已完成',
  failed: '同步失败',
}

export const statusLabels: Record<string, string> = {
  waiting: '待交付 WB',
  sorted: '已分拣',
  sold: '已签收',
  canceled: '卖家取消',
  canceled_by_carrier: '承运商取消',
  canceled_by_client: '买家拒收（平台标记）',
  declined_by_client: '买家取消',
  defect: '瑕疵退回',
  ready_for_pickup: '待自提',
  delivering_by_carrier: '配送中',
  accepted_by_carrier: '已揽收',
  sent_to_carrier: '发往承运商',
  postponed_delivery: '延迟配送',
}

export const statusDescriptions: Record<string, string> = {
  declined_by_client:
    'WB 文档定义为买家在下单初期主动取消，通常为下单后 1 小时内且尚未转入配货。保留原始状态码 declined_by_client。',
  canceled_by_client:
    'WB 文档定义为收货时取消/拒收，页面按平台状态单独展示。但 WB 官方说明该状态也可能包含其他买家取消原因，因此这不是已核实的拒收原因，需结合平台订单详情或物流记录确认。原始状态码 canceled_by_client。',
  canceled:
    '按WB中国区FBS接口定义，wbStatus=canceled 表示卖家取消；supplierStatus=cancel 也是卖家取消标记。取消分类不代表已产生罚款，实际罚款金额与原因以已发布财务报表为准。',
}

export const supplierLabels: Record<string, string> = {
  new: '新订单',
  confirm: '待打包',
  complete: '配送中',
  cancel: '卖家取消',
  cancel_carrier: '承运商取消',
}

export const historyStatusLabels: Record<string, string> = {
  ...statusLabels,
  created: '订单已创建',
  new: '新订单',
  assembling: '商家备货中',
  assembled: '备货完成',
  on_way_to_delivery_service: '正在交付物流',
  dispatched_from_wh: '已出库',
  customs_clearance: '清关中',
  customs_clearance_completed: '清关完成',
  departed_from_origin_country: '已离开发货国',
  arrived_in_destination_country: '已到达目的国',
  accepted_at_wb_sc: 'WB 分拣中心已接收',
  arrived_at_wb_sc: '已到达 WB 分拣中心',
  departed_from_wb_sc: '已离开 WB 分拣中心',
  arrived_at_pickup_point: '已到达自提点',
  ready_for_delivery: '待配送',
  out_for_delivery: '派送中',
  delivered: '已送达',
  returned: '已退回',
  returning: '退回途中',
  canceled_by_seller: '卖家取消',
  accepted_by_carrier: '承运商已揽收',
  sent_to_carrier: '已发往承运商',
  delivering_by_carrier: '承运商配送中',
  postponed_delivery: '延迟配送',
}

export function historyStatusLabel(code?: string | null) {
  return code ? historyStatusLabels[code] || '其他状态' : '状态未知'
}

export const productActionLabels: Record<string, string> = {
  edit: '商品编辑',
  list: 'FBS 上架 / 库存更新',
  delist: 'FBS 下架',
  recover: '恢复回收站商品',
}

export const resourceLabels: Record<string, string> = {
  products: '商品同步（含回收站）',
  ratings: '商品评分同步',
  finance: '财务明细同步',
  orders: 'FBS 订单同步',
}
