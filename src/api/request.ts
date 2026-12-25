interface Envelope<T> {
  code: number
  message: string
  data: T
}

interface RequestOptions {
  method?: string
  body?: unknown
  signal?: AbortSignal
}

export const AUTH_STORAGE_KEY = 'leap-admin-session'

/** Read the credential from storage shared by every tab of this origin. */
export function getAuthToken(): string {
  try {
    const token = localStorage.getItem(AUTH_STORAGE_KEY)
    if (token) return token
    const legacyToken = sessionStorage.getItem(AUTH_STORAGE_KEY)
    if (legacyToken) {
      try {
        localStorage.setItem(AUTH_STORAGE_KEY, legacyToken)
        sessionStorage.removeItem(AUTH_STORAGE_KEY)
      } catch {
        return legacyToken
      }
      return legacyToken
    }
    return ''
  } catch {
    try {
      return sessionStorage.getItem(AUTH_STORAGE_KEY) || ''
    } catch {
      return ''
    }
  }
}

export function setAuthToken(token: string) {
  try {
    localStorage.setItem(AUTH_STORAGE_KEY, token)
    sessionStorage.removeItem(AUTH_STORAGE_KEY)
  } catch {
    try {
      sessionStorage.setItem(AUTH_STORAGE_KEY, token)
    } catch {
      // Storage can be unavailable in restricted contexts.
    }
  }
}

export function clearAuthToken() {
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY)
  } catch {
    // Fall through to legacy storage cleanup.
  }
  try {
    sessionStorage.removeItem(AUTH_STORAGE_KEY)
  } catch {
    // Storage may be unavailable.
  }
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const base = import.meta.env.VITE_API_BASE || '/api/v1/wb-admin'
  const response = await fetch(base + path, {
    method: options.method || 'GET',
    cache: 'no-store',
    signal: options.signal,
    headers: {
      Authorization: `Bearer ${getAuthToken()}`,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(options.body ? { body: JSON.stringify(options.body) } : {}),
  })

  let result: Envelope<T> & { detail?: unknown }

  try {
    result = await response.json()
  } catch {
    throw new Error('无法连接后台，请检查服务是否启动')
  }

  if (response.status === 401 || [401, 40100].includes(result.code)) {
    window.dispatchEvent(new Event('leap:unauthorized'))
  }

  if (!response.ok || (result.code !== undefined && result.code !== 200)) {
    const message = result.message || result.detail
    throw new Error(typeof message === 'string' ? message : '提交内容不完整，请检查后重试')
  }

  return result.data
}

export function queryString(params: object): string {
  return new URLSearchParams(
    Object.entries(params)
      .filter(([, value]) => value !== '' && value != null)
      .map(([key, value]) => [key, String(value)]),
  ).toString()
}

/** Authenticated binary download; an API error is never saved as an empty ZIP. */
export async function requestDownload(path: string, signal?: AbortSignal) {
  const base = import.meta.env.VITE_API_BASE || '/api/v1/wb-admin'
  const response = await fetch(base + path, {
    cache: 'no-store',
    signal,
    headers: { Authorization: `Bearer ${getAuthToken()}` },
  })
  if (response.status === 401) window.dispatchEvent(new Event('leap:unauthorized'))
  if (!response.ok || !response.headers.get('Content-Type')?.includes('application/zip')) {
    const error = await response.json().catch(() => ({}))
    throw new Error(
      error.message || (typeof error.detail === 'string' ? error.detail : '下载失败，请稍后重试'),
    )
  }
  const blob = await response.blob()
  if (!blob.size) throw new Error('下载文件为空，请重新下载')
  return { blob, count: response.headers.get('X-Order-Count') }
}
