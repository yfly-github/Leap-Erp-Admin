import { onMounted, onUnmounted, ref, shallowRef, watch, type Ref } from 'vue'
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
  const pageSize = ref(20)
  const search = ref('')
  const status = ref(options.initialStatus ?? '')
  const loading = ref(false)
  const error = ref('')
  const loadedAt = ref<string | null>(null)
  const appliedQuery = shallowRef<PageQuery | null>(null)
  let controller: AbortController | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let serial = 0

  async function load() {
    controller?.abort()
    controller = new AbortController()
    const current = ++serial
    loading.value = true
    error.value = ''

    const query: PageQuery = {
      store_id: selectedStoreId.value ? Number(selectedStoreId.value) : undefined,
      page: page.value,
      page_size: pageSize.value,
      search: search.value,
      status: status.value,
      ...(additionalQuery?.value || {}),
    }
    try {
      const result = await fetchPage(query, controller.signal)

      if (current === serial) {
        meta.value = result.meta ?? null
        items.value = result.items
        total.value = result.total
        appliedQuery.value = query
        loadedAt.value = new Date().toISOString()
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
  watch([selectedStoreId, status, pageSize], reset)
  watch([revision, page], load, { immediate: true })
  watch(search, () => {
    clearTimeout(timer)
    timer = setTimeout(reset, 300)
  })

  function refreshWhenVisible() {
    if (!document.hidden && !loading.value) void load()
  }
  onMounted(() => {
    window.addEventListener('focus', refreshWhenVisible)
    document.addEventListener('visibilitychange', refreshWhenVisible)
  })
  onUnmounted(() => {
    serial++
    window.removeEventListener('focus', refreshWhenVisible)
    document.removeEventListener('visibilitychange', refreshWhenVisible)
    controller?.abort()
    clearTimeout(timer)
  })

  return {
    items,
    meta,
    total,
    page,
    pageSize,
    search,
    status,
    loading,
    error,
    loadedAt,
    appliedQuery,
    load,
  }
}
