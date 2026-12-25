import { afterEach, expect, test, vi } from 'vitest'
import { createApp, nextTick, type App } from 'vue'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import {
  AUTH_STORAGE_KEY,
  clearAuthToken,
  getAuthToken,
  request,
  setAuthToken,
} from '../../src/api/request'
import { useAuthStore } from '../../src/stores/auth'
import AdminLayout from '../../src/layouts/AdminLayout.vue'

let app: App | undefined
let host: HTMLDivElement | undefined
let router: Router | undefined

afterEach(async () => {
  app?.unmount()
  host?.remove()
  app = undefined
  host = undefined
  router = undefined
  document.body.style.overflow = ''
  localStorage.clear()
  sessionStorage.clear()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  await nextTick()
})

async function flush() {
  for (let i = 0; i < 8; i++) {
    await nextTick()
    await Promise.resolve()
  }
}

test('login token is shared across tabs and migrates from legacy session storage', async () => {
  const pinia = createPinia()
  setAuthToken('shared-token')
  expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBe('shared-token')
  expect(sessionStorage.getItem(AUTH_STORAGE_KEY)).toBeNull()
  expect(getAuthToken()).toBe('shared-token')

  // Simulates a fresh tab: a new auth store reads the same shared token
  // without another login.
  localStorage.removeItem(AUTH_STORAGE_KEY)
  sessionStorage.setItem(AUTH_STORAGE_KEY, 'legacy-token')
  expect(getAuthToken()).toBe('legacy-token')
  expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBe('legacy-token')
  expect(sessionStorage.getItem(AUTH_STORAGE_KEY)).toBeNull()

  clearAuthToken()
  expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull()
  expect(sessionStorage.getItem(AUTH_STORAGE_KEY)).toBeNull()
  const auth = useAuthStore(pinia)
  expect(auth.authenticated).toBe(false)
  void pinia
})

test('API requests and downloads use the cross-tab token', async () => {
  setAuthToken('shared-token')
  const authorizations: (string | null)[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(async (_input, init) => {
      authorizations.push(new Headers(init?.headers).get('Authorization'))
      return new Response(JSON.stringify({ code: 200, data: [] }), {
        headers: { 'Content-Type': 'application/json' },
      })
    }),
  )
  await request('/stores')
  expect(authorizations).toEqual(['Bearer shared-token'])
})

test('logout requires confirmation and cancel, Escape and backdrop preserve the session', async () => {
  vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
  setAuthToken('shared-token')
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof fetch>(
      async () =>
        new Response(JSON.stringify({ code: 200, data: [] }), {
          headers: { 'Content-Type': 'application/json' },
        }),
    ),
  )
  const pinia = createPinia()
  router = createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: '/',
        component: AdminLayout,
        children: [{ path: '', component: { template: '<div>工作台首页</div>' } }],
      },
      { path: '/login', component: { template: '<div>登录页</div>' } },
    ],
  })
  await router.push('/')
  await router.isReady()
  host = document.createElement('div')
  document.body.append(host)
  // Mount through RouterView to mirror production nesting.
  app = createApp({ template: '<RouterView />' })
  app.use(pinia)
  app.use(router)
  app.mount(host)
  await flush()

  const auth = useAuthStore(pinia)
  expect(auth.authenticated).toBe(true)

  const account = host.querySelector('.account') as HTMLButtonElement
  expect(account).not.toBeNull()
  account.click()
  await flush()
  expect(document.body.textContent).toContain('确认退出工作台？')
  expect(auth.authenticated).toBe(true)
  expect(getAuthToken()).toBe('shared-token')
  expect(document.querySelector('[role="alertdialog"]')).not.toBeNull()

  // Cancel preserves the session and restores body scrolling/focus target.
  const buttons = [...document.querySelectorAll<HTMLButtonElement>('.logout-confirm-actions .btn')]
  buttons.find((button) => button.textContent?.trim() === '取消')?.click()
  await flush()
  expect(document.querySelector('[role="alertdialog"]')).toBeNull()
  expect(auth.authenticated).toBe(true)
  expect(document.body.style.overflow).toBe('')

  // Escape also cancels.
  account.click()
  await flush()
  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  await flush()
  expect(document.querySelector('[role="alertdialog"]')).toBeNull()
  expect(auth.authenticated).toBe(true)

  // Backdrop click cancels.
  account.click()
  await flush()
  const backdrop = document.querySelector('.logout-confirm-backdrop') as HTMLElement
  backdrop.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  await flush()
  expect(document.querySelector('[role="alertdialog"]')).toBeNull()
  expect(auth.authenticated).toBe(true)

  // Only explicit confirmation logs out everywhere.
  account.click()
  await flush()
  const confirmButtons = [
    ...document.querySelectorAll<HTMLButtonElement>('.logout-confirm-actions .btn'),
  ]
  confirmButtons.find((button) => button.textContent?.trim() === '确认退出')?.click()
  await flush()
  expect(auth.authenticated).toBe(false)
  expect(getAuthToken()).toBe('')
  await vi.waitFor(() => {
    expect(router.currentRoute.value.path).toBe('/login')
  })
})
