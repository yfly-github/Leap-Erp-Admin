import { afterEach, expect, test, vi } from 'vitest'
import { createApp, nextTick, type App } from 'vue'
import { createPinia, setActivePinia } from 'pinia'
import { useWorkspaceStore } from '../../src/stores/workspace'
import { useAccountBalances } from '../../src/composables/useAccountBalances'
import FinanceSyncStatus from '../../src/views/analytics/components/FinanceSyncStatus.vue'
import type { AccountSnapshot } from '../../src/types/account'
import type { SyncJob } from '../../src/types/wb'

const api = vi.hoisted(() => ({ fetchAccounts: vi.fn(), refreshAccountBalance: vi.fn() }))
vi.mock('../../src/api/wb', async (load) => ({ ...(await load<object>()), ...api }))
let app: App | undefined
let host: HTMLDivElement | undefined
afterEach(() => {
  app?.unmount()
  host?.remove()
  app = undefined
  host = undefined
  localStorage.clear()
  vi.clearAllMocks()
})
async function flush() {
  for (let i = 0; i < 5; i++) {
    await nextTick()
    await Promise.resolve()
  }
}
const account: AccountSnapshot = {
  store_id: 1,
  store_name: '测试店铺',
  balance: { currency: 'CNY', current: '1040.40', for_withdraw: '873.99', unit_divisor: '100' },
  fetched_at: '2026-12-25T00:53:10Z',
  next_request_at: null,
  error: null,
  reports: { date_from: '2026-10-01', date_to: '2026-12-23', synced_at: null, amounts: [] },
}
const job: SyncJob = {
  id: 1,
  store_id: 1,
  kind: 'finance',
  mode: 'full',
  status: 'success',
  processed: 54,
  error: null,
  created_at: '2026-12-25T00:50:00Z',
  finished_at: '2026-12-25T00:53:10Z',
  phase: 'complete',
  verification: {
    state: 'evidence_pending',
    message: '差额待官方凭证',
    checked_at: '2026-12-25T00:53:10Z',
    report_date_from: '2026-10-01',
    report_date_to: '2026-12-23',
    balance_at: account.fetched_at,
    balance_error: null,
    next_balance_request_at: null,
    groups: [
      {
        currency: 'CNY',
        report_net: '954.43',
        detail_net: '954.430000',
        balance: '1040.40',
        difference: '85.970000',
        reports_complete: true,
      },
    ],
  },
}
test('page loading and job revisions only read cached balances; a manual refresh makes the remote call', async () => {
  const pinia = createPinia()
  setActivePinia(pinia)
  const workspace = useWorkspaceStore()
  workspace.stores = [
    {
      id: 1,
      name: '测试店铺',
      enabled: true,
      authorized: true,
      domain: 'wildberries.cn',
      product_count: 0,
      order_count: 49,
      jobs: [],
    },
  ]
  workspace.selectStore('1')
  api.fetchAccounts.mockResolvedValue([account])
  api.refreshAccountBalance.mockResolvedValue(account)
  let refresh: () => Promise<void> = async () => {}
  host = document.createElement('div')
  document.body.append(host)
  app = createApp({
    setup() {
      const balances = useAccountBalances()
      refresh = balances.refresh
      return () => null
    },
  })
  app.use(pinia)
  app.mount(host)
  await flush()
  expect(api.fetchAccounts).toHaveBeenCalledTimes(1)
  expect(api.refreshAccountBalance).not.toHaveBeenCalled()
  workspace.revision++
  await flush()
  expect(api.fetchAccounts).toHaveBeenCalledTimes(2)
  expect(api.refreshAccountBalance).not.toHaveBeenCalled()
  await refresh()
  expect(api.refreshAccountBalance).toHaveBeenCalledTimes(1)
})
test('completed downloads retain the exact difference and show report and balance cutoffs', async () => {
  host = document.createElement('div')
  document.body.append(host)
  app = createApp(FinanceSyncStatus, { jobs: [job], accounts: [account] })
  app.mount(host)
  await flush()
  expect(host.textContent).toContain('差额待官方凭证')
  expect(host.textContent).toContain('85.97')
  expect(host.textContent).toContain('2026-12-23')
  expect(host.textContent).not.toContain('本次账面已对平')
})
test('an independently refreshed balance invalidates the previous matched label', async () => {
  const matched: SyncJob = { ...job, verification: { ...job.verification!, state: 'matched' } }
  host = document.createElement('div')
  document.body.append(host)
  app = createApp(FinanceSyncStatus, {
    jobs: [matched],
    accounts: [{ ...account, fetched_at: '2026-12-25T01:00:00Z' }],
  })
  app.mount(host)
  await flush()
  expect(host.textContent).toContain('余额已更新')
  expect(host.textContent).not.toContain('本次账面已对平')
})
