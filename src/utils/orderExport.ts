import type { Order, PageQuery, PageResult } from '../types/wb'

/** Read every matching page with one captured query; never return a partial file. */
export async function collectFilteredOrders(
  fetchPage: (query: PageQuery, signal?: AbortSignal) => Promise<PageResult<Order>>,
  query: Partial<PageQuery>,
  signal: AbortSignal,
  progress: (count: number, total: number) => void = () => {},
) {
  const captured = { ...query }
  const orders: Order[] = []
  const seen = new Set<string>()
  let total: number | undefined
  for (let page = 1; ; page++) {
    signal.throwIfAborted()
    const result = await fetchPage({ ...captured, page, page_size: 100 }, signal)
    signal.throwIfAborted()
    if (total == null) total = result.total
    if (result.total !== total) throw new Error('导出期间订单数量发生变化，请待同步完成后重试')
    for (const order of result.items) {
      const key = order.store_id + ':' + order.id
      if (seen.has(key)) throw new Error('导出期间订单排序发生变化，请重新导出')
      seen.add(key)
      orders.push(order)
    }
    if (orders.length > total || (!result.items.length && orders.length < total))
      throw new Error('导出数据不完整，请重新导出')
    progress(orders.length, total)
    if (orders.length === total) return orders
  }
}

export function csvCell(value: string | number | null | undefined) {
  let text = value == null ? '' : String(value)
  // Prevent spreadsheet formulas, retaining signed decimal amounts as numbers.
  if (/^\s*[=+\-@\t\r]/.test(text) && !/^-?\d+(\.\d+)?$/.test(text)) text = "'" + text
  return '"' + text.replaceAll('"', '""') + '"'
}

export function serializeCsv(rows: (string | number | null | undefined)[][]) {
  return '\uFEFF' + rows.map((row) => row.map(csvCell).join(',')).join('\r\n')
}
