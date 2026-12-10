import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import type { User } from '../types'
import { authService } from '../services/auth'
import { useBackendStatus } from './BackendStatusContext'
import { supabase, hasSupabaseConfig } from '../lib/supabase'

interface AuthContextValue {
  user: User | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<void>
  signInWithGoogle: () => Promise<void>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
  isLecturer: boolean
  isStudent: boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const { readyVersion } = useBackendStatus()

  const refreshProfile = useCallback(async () => {
    const profile = await authService.fetchProfile()
    setUser(profile)
  }, [])

  useEffect(() => {
    if (readyVersion > 0 && hasSupabaseConfig) {
      supabase.auth.getSession().then(({ data }) => {
        if (data.session?.user) {
          refreshProfile()
        }
      })
    }
  }, [readyVersion, refreshProfile])

  useEffect(() => {
    let mounted = true

    const init = async () => {
      try {
        if (!hasSupabaseConfig) {
          if (mounted) setUser(null)
          return
        }
        const { data } = await supabase.auth.getSession()
        if (!mounted) return
        if (data.session?.user) {
          const profile = await authService.fetchProfile()
          if (mounted) setUser(profile)
        } else {
          setUser(null)
        }
      } finally {
        if (mounted) setLoading(false)
      }
    }

    init()

    if (!hasSupabaseConfig) {
      return () => {
        mounted = false
      }
    }

    const { data: sub } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return
      if (event === 'SIGNED_OUT') {
        setUser(null)
        return
      }
      if (session?.user) {
        const profile = await authService.fetchProfile()
        if (mounted) setUser(profile)
      }
    })

    return () => {
      mounted = false
      sub.subscription.unsubscribe()
    }
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    const u = await authService.signInWithEmail(email, password)
    setUser(u)
  }, [])

  const signInWithGoogle = useCallback(async () => {
    await authService.signInWithGoogle()
  }, [])

  const signOut = useCallback(async () => {
    await authService.signOut()
    setUser(null)
  }, [])

  const isLecturer = user?.role === 'lecturer' || user?.platformRole === 'lecturer'

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        signIn,
        signInWithGoogle,
        signOut,
        refreshProfile,
        isLecturer,
        isStudent: !isLecturer,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
