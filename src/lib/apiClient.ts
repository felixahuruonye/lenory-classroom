/**
 * Central HTTP client for LENORY CLASSROOM → Render API.
 * Attaches Supabase access token. Never logs tokens.
 *
 * VITE_API_BASE_URL = API origin only (no trailing /api), e.g. https://your-app.onrender.com
 * Paths must start with /api/...
 */
import { supabase } from './supabase'

export class ApiError extends Error {
  status: number
  body: unknown

  constructor(message: string, status: number, body?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.body = body
  }
}

type ConnectionListener = (event: 'waking' | 'ready') => void
const connectionListeners = new Set<ConnectionListener>()

export function onBackendConnectionEvent(listener: ConnectionListener): () => void {
  connectionListeners.add(listener)
  return () => connectionListeners.delete(listener)
}

function emitConnectionEvent(event: 'waking' | 'ready') {
  connectionListeners.forEach((fn) => {
    try {
      fn(event)
    } catch {
      // ignore
    }
  })
}

function isAiStudioHost(): boolean {
  if (typeof window === 'undefined') return false
  return window.location.hostname.endsWith('.run.app')
}

function getBaseUrl(): string {
  if (isAiStudioHost()) {
    return ''
  }
  const base = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/$/, '')
  return base
}

async function getAccessToken(): Promise<string | null> {
  const { data } = await supabase.auth.getSession()
  return data.session?.access_token ?? null
}

export type RequestOptions = {
  method?: string
  body?: unknown
  auth?: boolean
  headers?: Record<string, string>
  signal?: AbortSignal
}

async function fetchWithRetry(
  url: string,
  init: RequestInit,
  canRetry: boolean
): Promise<Response> {
  try {
    const res = await fetch(url, init)
    if (res.status === 502 || res.status === 503 || res.status === 504) {
      emitConnectionEvent('waking')
      if (canRetry) {
        await new Promise((r) => setTimeout(r, 1500))
        return fetch(url, init)
      }
    }
    return res
  } catch (err) {
    emitConnectionEvent('waking')
    if (canRetry) {
      await new Promise((r) => setTimeout(r, 1500))
      return fetch(url, init)
    }
    throw err
  }
}

export async function apiRequest<T = unknown>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { method = 'GET', body, auth = true, headers = {}, signal } = options
  const useProxy = isAiStudioHost()
  const base = getBaseUrl()
  if (!useProxy && !base) {
    throw new ApiError('Backend API URL (VITE_API_BASE_URL) is not configured', 0)
  }
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const url = `${base}${normalizedPath}`

  const reqHeaders: Record<string, string> = {
    Accept: 'application/json',
    ...headers,
  }

  if (body !== undefined) {
    reqHeaders['Content-Type'] = 'application/json'
  }

  if (auth) {
    const token = await getAccessToken()
    if (!token) {
      throw new ApiError('Not authenticated', 401)
    }
    reqHeaders.Authorization = `Bearer ${token}`
  }

  let response: Response
  try {
    response = await fetchWithRetry(
      url,
      {
        method,
        headers: reqHeaders,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal,
      },
      method.toUpperCase() === 'GET' && !signal?.aborted
    )
  } catch (err: any) {
    emitConnectionEvent('waking')
    throw new ApiError(err?.message || 'Network error', 0)
  }

  const contentType = response.headers.get('content-type') || ''
  const isJson = contentType.includes('application/json')
  const payload = isJson ? await response.json().catch(() => null) : await response.text()

  if (!response.ok) {
    if (response.status >= 502 && response.status <= 504) {
      emitConnectionEvent('waking')
    }
    const message =
      (payload && typeof payload === 'object' && (payload as any).message) ||
      (payload && typeof payload === 'object' && (payload as any).error) ||
      (typeof payload === 'string' && !contentType.includes('text/html') && payload) ||
      defaultMessage(response.status)
    throw new ApiError(String(message), response.status, payload)
  }

  if (!isJson && contentType.includes('text/html')) {
    throw new ApiError('Backend returned HTML instead of JSON. Verify VITE_API_BASE_URL.', 502)
  }

  emitConnectionEvent('ready')
  return payload as T
}

function defaultMessage(status: number): string {
  switch (status) {
    case 401:
      return 'Unauthorized'
    case 403:
      return 'Forbidden'
    case 404:
      return 'Not found'
    case 422:
      return 'Validation error'
    case 500:
      return 'Server error'
    default:
      return `Request failed (${status})`
  }
}

export const api = {
  get: <T = unknown>(path: string, opts?: Omit<RequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(path, { ...opts, method: 'GET' }),
  post: <T = unknown>(path: string, body?: unknown, opts?: Omit<RequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(path, { ...opts, method: 'POST', body }),
  put: <T = unknown>(path: string, body?: unknown, opts?: Omit<RequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(path, { ...opts, method: 'PUT', body }),
  patch: <T = unknown>(path: string, body?: unknown, opts?: Omit<RequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(path, { ...opts, method: 'PATCH', body }),
  delete: <T = unknown>(path: string, opts?: Omit<RequestOptions, 'method' | 'body'>) =>
    apiRequest<T>(path, { ...opts, method: 'DELETE' }),
}
