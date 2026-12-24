import type { PageQuery } from '../types/wb'

function dateLabel(value: string, exclusiveEnd = false) {
  const date = new Date(new Date(value).getTime() - (exclusiveEnd ? 1 : 0))
  if (Number.isNaN(date.getTime())) return '日期异常'
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('/')
}

export function orderQueryLabel(query: Partial<PageQuery>) {
  const field = query.time_field === 'signed_at' ? '签收时间' : '下单时间'
  const start = query.date_from ? dateLabel(query.date_from) : ''
  const end = query.date_to ? dateLabel(query.date_to, true) : ''
  const range =
    start && end ? start + ' — ' + end : start ? start + ' 起' : end ? '截至 ' + end : '全部时间'
  return field + ' · ' + range
}
