import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import type { User } from '../types'
import { authService } from '../services/auth'
import { supabase, isDemoModeEnabled } from '../lib/supabase'

interface AuthContextValue {
  user: User | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<void>
  signInWithGoogle: () => Promise<void>
  signOut: () => Promise<void>
  switchDemoRole: (role: 'lecturer' | 'student', studentIndex?: number) => void
  refreshProfile: () => Promise<void>
  isLecturer: boolean
  isStudent: boolean
  demoMode: boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const demoMode = isDemoModeEnabled()

  const refreshProfile = useCallback(async () => {
    const profile = await authService.fetchProfile()
    setUser(profile)
  }, [])

  useEffect(() => {
    let mounted = true

    const init = async () => {
      try {
        if (demoMode) {
          const profile = await authService.fetchProfile()
          if (mounted) setUser(profile)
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
  }, [demoMode])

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

  const switchDemoRole = useCallback(
    (role: 'lecturer' | 'student', studentIndex = 0) => {
      if (!demoMode || !authService.switchDemoRole) return
      const u = authService.switchDemoRole(role, studentIndex)
      setUser(u)
    },
    [demoMode]
  )

  const isLecturer = user?.role === 'lecturer' || user?.platformRole === 'lecturer'

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        signIn,
        signInWithGoogle,
        signOut,
        switchDemoRole,
        refreshProfile,
        isLecturer,
        isStudent: !isLecturer,
        demoMode,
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
