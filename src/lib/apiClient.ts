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

function getBaseUrl(): string {
  const base = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '')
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

export async function apiRequest<T = unknown>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { method = 'GET', body, auth = true, headers = {}, signal } = options
  const base = getBaseUrl()
  if (!base) {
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
    response = await fetch(url, {
      method,
      headers: reqHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    })
  } catch (err: any) {
    throw new ApiError(err?.message || 'Network error', 0)
  }

  const contentType = response.headers.get('content-type') || ''
  const isJson = contentType.includes('application/json')
  const payload = isJson ? await response.json().catch(() => null) : await response.text()

  if (!response.ok) {
    const message =
      (payload && typeof payload === 'object' && (payload as any).message) ||
      (typeof payload === 'string' && !contentType.includes('text/html') && payload) ||
      defaultMessage(response.status)
    throw new ApiError(String(message), response.status, payload)
  }

  if (!isJson && contentType.includes('text/html')) {
    throw new ApiError('Backend returned HTML instead of JSON. Verify VITE_API_BASE_URL.', 502)
  }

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
