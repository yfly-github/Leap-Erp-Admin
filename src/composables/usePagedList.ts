import { onUnmounted, ref, shallowRef, watch, type Ref } from 'vue'
import { storeToRefs } from 'pinia'
import type { PageQuery, PageResult } from '../types/wb'
import { useWorkspaceStore } from '../stores/workspace'
import { errorMessage } from './useNotification'

export function usePagedList<T, M = unknown>(
  fetchPage: (query: PageQuery, signal?: AbortSignal) => Promise<PageResult<T, M>>,
  additionalQuery?: Ref<Partial<PageQuery>>,
  options: { initialStatus?: string } = {},
) {
  const { selectedStoreId, revision } = storeToRefs(useWorkspaceStore())
  const items = shallowRef<T[]>([])
  const meta = shallowRef<M | null>(null)
  const total = ref(0)
  const page = ref(1)
  const search = ref('')
  const status = ref(options.initialStatus ?? '')
  const loading = ref(false)
  const error = ref('')
  let controller: AbortController | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let serial = 0

  async function load() {
    controller?.abort()
    controller = new AbortController()
    const current = ++serial
    loading.value = true
    error.value = ''

    try {
      const result = await fetchPage(
        {
          store_id: selectedStoreId.value ? Number(selectedStoreId.value) : undefined,
          page: page.value,
          page_size: 20,
          search: search.value,
          status: status.value,
          ...(additionalQuery?.value || {}),
        },
        controller.signal,
      )

      if (current === serial) {
        meta.value = result.meta ?? null
        items.value = result.items
        total.value = result.total
      }
    } catch (cause) {
      if (!(cause instanceof DOMException && cause.name === 'AbortError') && current === serial) {
        error.value = errorMessage(cause)
        meta.value = null
        items.value = []
        total.value = 0
      }
    } finally {
      if (current === serial) loading.value = false
    }
  }

  function reset() {
    if (page.value !== 1) page.value = 1
    else void load()
  }

  if (additionalQuery) watch(additionalQuery, reset)
  watch([selectedStoreId, status], reset)
  watch([revision, page], load, { immediate: true })
  watch(search, () => {
    clearTimeout(timer)
    timer = setTimeout(reset, 300)
  })

  onUnmounted(() => {
    controller?.abort()
    clearTimeout(timer)
  })

  return { items, meta, total, page, search, status, loading, error, load }
}
