import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import { Server, Loader2, CheckCircle2 } from 'lucide-react'
import { api, onBackendConnectionEvent } from '../lib/apiClient'

interface BackendStatusContextValue {
  status: 'unknown' | 'waking' | 'ready'
  readyVersion: number
  checkNow: () => Promise<boolean>
}

const BackendStatusContext = createContext<BackendStatusContextValue | null>(null)

export function BackendStatusProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<'unknown' | 'waking' | 'ready'>('unknown')
  const [readyVersion, setReadyVersion] = useState(0)
  const pollingRef = useRef<number | null>(null)

  const checkHealth = useCallback(async (): Promise<boolean> => {
    try {
      const res = await api.get<{ ok?: boolean }>('/api/health', { auth: false })
      if (res && (res.ok === true || typeof res === 'object')) {
        setStatus((prev) => {
          if (prev !== 'ready') {
            setReadyVersion((v) => v + 1)
          }
          return 'ready'
        })
        return true
      }
    } catch {
      // Backend still waking up / unreachable
    }
    setStatus('waking')
    return false
  }, [])

  useEffect(() => {
    const unsub = onBackendConnectionEvent((event) => {
      if (event === 'waking') {
        setStatus((prev) => (prev === 'waking' ? prev : 'waking'))
      } else if (event === 'ready') {
        setStatus((prev) => {
          if (prev !== 'ready') {
            setReadyVersion((v) => v + 1)
          }
          return 'ready'
        })
      }
    })
    return unsub
  }, [])

  // Initial health check on app mount (silent if already awake; shows waking card if delayed/failing)
  useEffect(() => {
    let mounted = true
    const slowTimer = window.setTimeout(() => {
      if (mounted) {
        setStatus((prev) => (prev === 'unknown' ? 'waking' : prev))
      }
    }, 1200)

    checkHealth().finally(() => {
      window.clearTimeout(slowTimer)
    })

    return () => {
      mounted = false
      window.clearTimeout(slowTimer)
    }
  }, [checkHealth])

  // Poll every 3.5 seconds ONLY while status === 'waking' until Render comes back online
  useEffect(() => {
    if (status !== 'waking') {
      if (pollingRef.current) {
        window.clearInterval(pollingRef.current)
        pollingRef.current = null
      }
      return
    }
    pollingRef.current = window.setInterval(() => {
      checkHealth()
    }, 3500)
    return () => {
      if (pollingRef.current) {
        window.clearInterval(pollingRef.current)
        pollingRef.current = null
      }
    }
  }, [status, checkHealth])

  return (
    <BackendStatusContext.Provider value={{ status, readyVersion, checkNow: checkHealth }}>
      {children}
      {status === 'waking' && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-[420px] z-[70] rounded-2xl border border-brand-200 dark:border-brand-800 bg-white dark:bg-slate-900 shadow-2xl p-4 animate-slide-up"
        >
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-xl bg-brand-100 dark:bg-brand-900/50 flex items-center justify-center shrink-0">
              <Loader2 className="h-5 w-5 text-brand-600 animate-spin" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <Server className="h-3.5 w-3.5 text-brand-600 shrink-0" />
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  Connecting to Lenory Ai System, please wait ✋ while we verify you, this will take a few minutes
                </p>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                Waking up the LENORY server. Once active, this card closes and your classrooms sync automatically from Supabase.
              </p>
              <div className="mt-2.5 flex items-center gap-2 text-[11px] text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span>Your saved classrooms & sessions stay safe</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </BackendStatusContext.Provider>
  )
}

export function useBackendStatus() {
  const ctx = useContext(BackendStatusContext)
  if (!ctx) throw new Error('useBackendStatus must be used within BackendStatusProvider')
  return ctx
}
