import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { enqueueSync, fetchStores } from '../api/wb'
import type { ResourceKind, Store, SyncMode } from '../types/wb'

export const useWorkspaceStore = defineStore('workspace', () => {
  const stores = ref<Store[]>([])
  const selectedStoreId = ref(localStorage.getItem('leap-selected-store') || '')
  const revision = ref(0)
  const loading = ref(false)
  const error = ref('')
  let signature = ''
  let activeRequest: Promise<void> | null = null

  const selectedStore = computed(() =>
    stores.value.find((store) => String(store.id) === selectedStoreId.value),
  )

  const stats = computed(() => ({
    products: stores.value.reduce((sum, store) => sum + store.product_count, 0),
    orders: stores.value.reduce((sum, store) => sum + store.order_count, 0),
    enabled: stores.value.filter((store) => store.enabled).length,
  }))

  function selectStore(id: string) {
    selectedStoreId.value = id
    localStorage.setItem('leap-selected-store', id)
  }

  function storeName(id: number) {
    return stores.value.find((store) => store.id === id)?.name || `店铺 ${id}`
  }

  async function refresh() {
    if (activeRequest) return activeRequest

    activeRequest = (async () => {
      loading.value = true
      error.value = ''

      try {
        const result = await fetchStores()
        const nextSignature = JSON.stringify(
          result.map((store) => [
            store.id,
            store.product_count,
            store.order_count,
            store.jobs.map((job) => [job.id, job.status, job.phase, job.processed, job.error]),
          ]),
        )

        if (signature !== nextSignature) {
          signature = nextSignature
          revision.value++
        }

        stores.value = result

        if (selectedStoreId.value && !selectedStore.value) selectStore('')
      } catch (cause) {
        error.value = cause instanceof Error ? cause.message : '读取店铺失败'
        throw cause
      } finally {
        loading.value = false
        activeRequest = null
      }
    })()

    return activeRequest
  }

  async function synchronize(kind: ResourceKind, mode: SyncMode = 'incremental', ids?: number[]) {
    const targets =
      ids ||
      (selectedStoreId.value
        ? [Number(selectedStoreId.value)]
        : stores.value
            .filter((store) => store.enabled && store.authorized)
            .map((store) => store.id))

    if (!targets.length) throw new Error('请先选择已启用并授权的店铺')

    const results = await Promise.allSettled(targets.map((id) => enqueueSync(id, kind, mode)))
    const failures = results.filter((result) => result.status === 'rejected')
    await refresh()

    if (failures.length) {
      const reason = (failures[0] as PromiseRejectedResult).reason
      throw new Error(
        `${targets.length - failures.length} 个任务已提交；${reason instanceof Error ? reason.message : '部分任务提交失败'}`,
      )
    }

    return `${targets.length} 个店铺已加入同步队列`
  }

  function clear() {
    stores.value = []
    signature = ''
    revision.value++
  }

  return {
    stores,
    selectedStoreId,
    selectedStore,
    revision,
    loading,
    error,
    stats,
    selectStore,
    storeName,
    refresh,
    synchronize,
    clear,
  }
})
