import { onUnmounted, ref, watch, type Ref } from 'vue'
import { queryString, requestDownload } from '../api/request'
import { errorMessage, useNotification } from './useNotification'
import type { PageQuery } from '../types/wb'

export function useOrderAuditDownload(query: Ref<Partial<PageQuery>>) {
  const busy = ref(false)
  const progress = ref('')
  const { notify } = useNotification()
  let controller: AbortController | undefined
  async function exportOrders() {
    if (busy.value) return
    const current = new AbortController()
    controller = current
    const captured = { ...query.value }
    delete captured.page
    delete captured.page_size
    busy.value = true
    progress.value = '正在生成核对包…'
    try {
      const result = await requestDownload(
        '/orders/export?' + queryString(captured),
        current.signal,
      )
      current.signal.throwIfAborted()
      const url = URL.createObjectURL(result.blob)
      const link = document.createElement('a')
      link.href = url
      link.download = '订单与费用核对_' + new Date().toISOString().slice(0, 10) + '.zip'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      notify(
        '已下载' +
          (result.count ? ' ' + result.count + ' 单' : '') +
          '核对包：订单汇总、逐条费用、销售退货事件及核对说明',
      )
    } catch (cause) {
      notify(
        current.signal.aborted ? '下载已取消，筛选条件发生变化或页面已关闭' : errorMessage(cause),
      )
    } finally {
      busy.value = false
      progress.value = ''
    }
  }
  watch(query, () => controller?.abort())
  onUnmounted(() => controller?.abort())
  return { busy, progress, exportOrders }
}
