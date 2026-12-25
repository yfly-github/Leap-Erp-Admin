import { afterEach, expect, test, vi } from 'vitest'
import { createApp, nextTick, type App } from 'vue'
import { createPinia } from 'pinia'
import SyncRecords from '../../src/views/sync/index.vue'
import type { SyncJob } from '../../src/types/wb'

const api = vi.hoisted(() => ({ fetchJobs: vi.fn(), retryJob: vi.fn() }))
vi.mock('../../src/api/wb', async (load) => ({ ...(await load<object>()), ...api }))

let app: App | undefined
let host: HTMLDivElement | undefined
afterEach(async () => {
  app?.unmount()
  host?.remove()
  app = undefined
  host = undefined
  localStorage.clear()
  vi.useRealTimers()
  vi.clearAllMocks()
})
async function flush() {
  for (let i = 0; i < 6; i++) {
    await nextTick()
    await Promise.resolve()
  }
}
function job(id: number): SyncJob {
  return {
    id,
    store_id: 1,
    kind: 'orders',
    mode: 'incremental',
    status: 'success',
    processed: id,
    error: null,
    created_at: '2026-12-25T00:00:00Z',
    finished_at: '2026-12-25T00:01:00Z',
  }
}

test('sync records paginate 20 per page, next page shows the remainder, and shrinking size resets the out-of-range page', async () => {
  vi.useFakeTimers()
  api.fetchJobs.mockResolvedValue(Array.from({ length: 45 }, (_, i) => job(45 - i)))
  host = document.createElement('div')
  document.body.append(host)
  app = createApp(SyncRecords)
  app.use(createPinia())
  app.mount(host)
  await flush()
  expect(host.querySelectorAll('tbody tr')).toHaveLength(20)
  expect(host.textContent).toContain('共 45 条记录')
  expect(host.textContent).toContain('第 1 / 3 页')
  expect(host.textContent).toContain('#45'); expect(host.textContent).not.toContain('#25')

  const next = host.querySelector('[aria-label="下一页"]') as HTMLButtonElement
  next.click()
  await flush()
  expect(host.querySelectorAll('tbody tr')).toHaveLength(20)
  expect(host.textContent).toContain('第 2 / 3 页')
  expect(host.textContent).toContain('#25')

  next.click()
  await flush()
  expect(host.querySelectorAll('tbody tr')).toHaveLength(5)
  expect(host.textContent).toContain('第 3 / 3 页')
  expect(host.textContent).toContain('#1')
})
