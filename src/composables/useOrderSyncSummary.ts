import { onUnmounted, ref, shallowRef, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { fetchSyncSummary } from '../api/wb'
import { useWorkspaceStore } from '../stores/workspace'
import { errorMessage } from './useNotification'
import type { StoreSyncSummary } from '../types/wb'

export function useOrderSyncSummary() {
  const { selectedStoreId, revision } = storeToRefs(useWorkspaceStore())
  const summaries = shallowRef<StoreSyncSummary[]>([])
  const error = ref('')
  let controller: AbortController | undefined
  let serial = 0

  async function load() {
    controller?.abort()
    controller = new AbortController()
    const current = ++serial
    error.value = ''
    try {
      const result = await fetchSyncSummary(
        selectedStoreId.value ? Number(selectedStoreId.value) : undefined,
        controller.signal,
      )
      if (current === serial) summaries.value = result
    } catch (cause) {
      if (current === serial && !controller.signal.aborted) {
        summaries.value = []
        error.value = errorMessage(cause)
      }
    }
  }
  watch(selectedStoreId, () => {
    summaries.value = []
    void load()
  })
  watch(revision, load, { immediate: true })
  onUnmounted(() => controller?.abort())
  return { summaries, error, load }
}
