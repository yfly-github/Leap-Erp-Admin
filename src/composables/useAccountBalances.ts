import { onUnmounted, ref, shallowRef, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { fetchAccounts, refreshAccountBalance } from '../api/wb'
import { useWorkspaceStore } from '../stores/workspace'
import { errorMessage } from './useNotification'
import type { AccountSnapshot } from '../types/account'

export function useAccountBalances() {
  const workspace = useWorkspaceStore()
  const { selectedStoreId, revision } = storeToRefs(workspace)
  const accounts = shallowRef<AccountSnapshot[]>([])
  const loading = ref(false)
  const error = ref('')
  let serial = 0
  let controller: AbortController | undefined

  async function load(refresh = false) {
    controller?.abort()
    controller = new AbortController()
    const signal = controller.signal
    const current = ++serial
    accounts.value = []
    loading.value = true
    error.value = ''
    try {
      const rows = await fetchAccounts(
        selectedStoreId.value ? Number(selectedStoreId.value) : undefined,
        signal,
      )
      if (current !== serial) return
      accounts.value = rows
      const targets = rows.filter((row) => {
        const shop = workspace.stores.find((store) => store.id === row.store_id)
        return (
          shop?.enabled &&
          shop.authorized &&
          (refresh || !row.fetched_at || Date.now() - Date.parse(row.fetched_at) > 300_000)
        )
      })
      const updates = await Promise.allSettled(
        targets.map((row) => refreshAccountBalance(row.store_id, signal)),
      )
      if (current !== serial) return
      const updated = new Map(
        updates.flatMap((result) =>
          result.status === 'fulfilled' ? [[result.value.store_id, result.value] as const] : [],
        ),
      )
      accounts.value = rows.map((row) => updated.get(row.store_id) || row)
      const failed = updates.find((result) => result.status === 'rejected')
      if (failed?.status === 'rejected') error.value = errorMessage(failed.reason)
    } catch (cause) {
      if (!signal.aborted && current === serial) error.value = errorMessage(cause)
    } finally {
      if (current === serial) loading.value = false
    }
  }
  watch([selectedStoreId, revision], () => load(), { immediate: true })
  onUnmounted(() => {
    serial++
    controller?.abort()
  })
  return { accounts, loading, error, refresh: () => load(true) }
}
