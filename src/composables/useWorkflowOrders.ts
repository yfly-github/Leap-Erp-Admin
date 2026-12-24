import { computed, ref, watch } from 'vue'
import { fetchOrders } from '../api/wb'
import { errorMessage } from './useNotification'
import { useOrderExport } from './useOrderExport'
import { workflowOrderCsv } from '../utils/orderWorkflow'
import type { Order, PageQuery, PageResult } from '../types/wb'
import type { OrderWorkflowKey } from '../types/orderWorkflow'

export function useWorkflowOrders(scope: Partial<PageQuery>, initialGroup: OrderWorkflowKey) {
  const group = ref(initialGroup)
  const status = ref('')
  const page = ref(1)
  const size = ref(20)
  const revision = ref(0)
  const data = ref<PageResult<Order> | null>(null)
  const loading = ref(false)
  const error = ref('')
  const query = computed<Partial<PageQuery>>(() => ({
    ...scope,
    comparison_group: group.value,
    status: status.value || scope.status,
  }))
  const exporter = useOrderExport(query, {
    serialize: workflowOrderCsv,
    filePrefix: 'WB状态对照',
    note: '，每单一行；可与WB导出表按订单编号比对',
  })
  watch(group, () => {
    status.value = ''
  })
  watch([query, size], () => {
    page.value = 1
  })
  watch(
    [query, page, size, revision],
    async (_, __, onCleanup) => {
      const controller = new AbortController()
      let canceled = false
      onCleanup(() => {
        canceled = true
        controller.abort()
      })
      loading.value = true
      error.value = ''
      data.value = null
      try {
        const result = await fetchOrders(
          { ...query.value, page: page.value, page_size: size.value },
          controller.signal,
        )
        if (!canceled) data.value = result
      } catch (cause) {
        if (!canceled) error.value = errorMessage(cause)
      } finally {
        if (!canceled) loading.value = false
      }
    },
    { immediate: true },
  )
  return {
    group,
    status,
    page,
    size,
    data,
    loading,
    error,
    exporter,
    retry: () => revision.value++,
  }
}
