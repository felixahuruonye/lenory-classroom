import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import type { User } from '../types'
import { authService } from '../services/auth'
import { useBackendStatus } from './BackendStatusContext'
import { supabase, hasSupabaseConfig } from '../lib/supabase'

interface AuthContextValue {
  user: User | null
  loading: boolean
  emailVerified: boolean | null
  authEmail: string | null
  signIn: (email: string, password: string) => Promise<void>
  signInWithGoogle: () => Promise<void>
  resendVerificationEmail: (email?: string) => Promise<void>
  refreshEmailVerification: () => Promise<boolean>
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
  isLecturer: boolean
  isStudent: boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [emailVerified, setEmailVerified] = useState<boolean | null>(null)
  const [authEmail, setAuthEmail] = useState<string | null>(null)
  const { readyVersion } = useBackendStatus()

  const refreshProfile = useCallback(async () => {
    if (!hasSupabaseConfig) {
      setUser(null)
      setEmailVerified(null)
      setAuthEmail(null)
      return
    }
    const { data, error } = await supabase.auth.getUser()
    if (error || !data.user) {
      setUser(null)
      setEmailVerified(null)
      setAuthEmail(null)
      return
    }
    const verified = Boolean(data.user.email_confirmed_at)
    setAuthEmail(data.user.email || null)
    setEmailVerified(verified)
    if (!verified) {
      setUser(null)
      return
    }
    try {
      const profile = await authService.fetchProfile()
      setUser(profile)
    } catch {
      setUser(null)
    }
  }, [])

  const refreshEmailVerification = useCallback(async () => {
    if (!hasSupabaseConfig) return false
    const { data, error } = await supabase.auth.getUser()
    if (error || !data.user) {
      setEmailVerified(null)
      setAuthEmail(null)
      setUser(null)
      return false
    }
    const verified = Boolean(data.user.email_confirmed_at)
    setEmailVerified(verified)
    setAuthEmail(data.user.email || null)
    if (verified) {
      const profile = await authService.fetchProfile()
      setUser(profile)
    } else {
      setUser(null)
    }
    return verified
  }, [])

  useEffect(() => {
    if (readyVersion > 0 && hasSupabaseConfig) refreshProfile().catch(() => {})
  }, [readyVersion, refreshProfile])

  useEffect(() => {
    let mounted = true

    const init = async () => {
      try {
        if (!hasSupabaseConfig) {
          if (mounted) {
            setUser(null)
            setEmailVerified(null)
            setAuthEmail(null)
          }
          return
        }
        const { data } = await supabase.auth.getSession()
        if (!mounted) return
        if (data.session?.user) {
          const verified = Boolean(data.session.user.email_confirmed_at)
          setAuthEmail(data.session.user.email || null)
          setEmailVerified(verified)
          if (verified) {
            const profile = await authService.fetchProfile()
            if (mounted) setUser(profile)
          } else {
            setUser(null)
          }
        } else {
          setUser(null)
          setEmailVerified(null)
          setAuthEmail(null)
        }
      } catch {
        if (mounted) setUser(null)
      } finally {
        if (mounted) setLoading(false)
      }
    }

    init()

    if (!hasSupabaseConfig) {
      return () => { mounted = false }
    }

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return
      if (event === 'SIGNED_OUT') {
        setUser(null)
        setEmailVerified(null)
        setAuthEmail(null)
        return
      }
      if (session?.user) {
        const verified = Boolean(session.user.email_confirmed_at)
        setAuthEmail(session.user.email || null)
        setEmailVerified(verified)
        if (verified) {
          // Do not await another Supabase request inside onAuthStateChange.
          void Promise.resolve().then(async () => {
            const profile = await authService.fetchProfile().catch(() => null)
            if (mounted) setUser(profile)
          })
        } else {
          setUser(null)
        }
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
    setAuthEmail(u.email)
    setEmailVerified(true)
  }, [])

  const signInWithGoogle = useCallback(async () => {
    await authService.signInWithGoogle()
  }, [])

  const resendVerificationEmail = useCallback(async (email?: string) => {
    const target = email || authEmail || user?.email
    if (!target) throw new Error('Enter the email address for your LENORY account.')
    await authService.resendVerificationEmail(target)
  }, [authEmail, user?.email])

  const signOut = useCallback(async () => {
    await authService.signOut()
    setUser(null)
    setEmailVerified(null)
    setAuthEmail(null)
  }, [])

  const isLecturer = user?.role === 'lecturer' || user?.platformRole === 'lecturer'

  return (
    <AuthContext.Provider value={{
      user, loading, emailVerified, authEmail, signIn, signInWithGoogle,
      resendVerificationEmail, refreshEmailVerification, signOut, refreshProfile,
      isLecturer, isStudent: !isLecturer,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
