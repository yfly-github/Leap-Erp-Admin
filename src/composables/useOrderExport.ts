import { onUnmounted, ref, watch, type Ref } from 'vue'
import { fetchOrders } from '../api/wb'
import { collectFilteredOrders } from '../utils/orderExport'
import { orderCsv } from '../utils/orderCsv'
import { useWorkspaceStore } from '../stores/workspace'
import { errorMessage, useNotification } from './useNotification'
import type { PageQuery } from '../types/wb'

interface OrderExportOptions {
  serialize?: typeof orderCsv
  filePrefix?: string
  note?: string
}
export function useOrderExport(query: Ref<Partial<PageQuery>>, options: OrderExportOptions = {}) {
  const workspace = useWorkspaceStore()
  const { notify } = useNotification()
  const busy = ref(false)
  const progress = ref('')
  let controller: AbortController | undefined

  async function exportOrders() {
    if (busy.value) return
    const current = new AbortController()
    controller = current
    const captured = { ...query.value }
    const names = new Map(workspace.stores.map((store) => [store.id, store.name]))
    busy.value = true
    progress.value = '正在准备…'
    try {
      const orders = await collectFilteredOrders(
        fetchOrders,
        captured,
        current.signal,
        (count, total) => {
          progress.value = count + ' / ' + total
        },
      )
      current.signal.throwIfAborted()
      if (!orders.length) {
        notify('当前条件没有可导出的订单')
        return
      }
      const csv = (options.serialize || orderCsv)(orders, (id) => names.get(id) || '店铺 ' + id)
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
      const link = document.createElement('a')
      const now = new Date()
      link.href = url
      link.download =
        (options.filePrefix || '订单核对') +
        '_' +
        now.getFullYear() +
        '-' +
        String(now.getMonth() + 1).padStart(2, '0') +
        '-' +
        String(now.getDate()).padStart(2, '0') +
        '.csv'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      notify(
        '已导出当前筛选的 ' + orders.length + ' 笔订单' + (options.note ?? '；多币种订单分行展示'),
      )
    } catch (cause) {
      if (current.signal.aborted) notify('导出已取消，筛选条件发生变化或页面已关闭')
      else notify(errorMessage(cause))
    } finally {
      busy.value = false
      progress.value = ''
    }
  }
  watch(query, () => controller?.abort())
  onUnmounted(() => controller?.abort())
  return { busy, progress, exportOrders }
}
