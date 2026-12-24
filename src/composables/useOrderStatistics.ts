import { onUnmounted, ref, shallowRef, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { fetchOrderStatistics } from '../api/wb'
import { useWorkspaceStore } from '../stores/workspace'
import { useOrderFilters } from './useOrderFilters'
import { errorMessage } from './useNotification'
import type { OrderStatistics, PageQuery } from '../types/wb'

export function useOrderStatistics() {
  const filters = useOrderFilters(30)
  const { selectedStoreId, revision } = storeToRefs(useWorkspaceStore())
  const data = shallowRef<OrderStatistics | null>(null)
  const appliedQuery = shallowRef<Partial<PageQuery>>({})
  const loading = ref(false)
  const loadedAt = ref<string | null>(null)
  const error = ref('')
  let controller: AbortController | undefined
  let serial = 0

  async function load() {
    controller?.abort()
    controller = new AbortController()
    const current = ++serial
    loading.value = true
    error.value = ''

    const query = {
      ...filters.query.value,
      store_id: selectedStoreId.value ? Number(selectedStoreId.value) : undefined,
      timezone_offset: -new Date().getTimezoneOffset(),
    }
    try {
      const result = await fetchOrderStatistics(query, controller.signal)

      if (current === serial) {
        data.value = result
        appliedQuery.value = query
        loadedAt.value = new Date().toISOString()
      }
    } catch (cause) {
      if (!(cause instanceof DOMException && cause.name === 'AbortError') && current === serial) {
        data.value = null
        error.value = errorMessage(cause)
      }
    } finally {
      if (current === serial) loading.value = false
    }
  }

  watch([selectedStoreId, revision, filters.query], load, { immediate: true })
  onUnmounted(() => controller?.abort())

  return { filters, data, appliedQuery, loading, error, loadedAt, load }
}
