import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import type { User } from '../types'
import { authService } from '../services/auth'

interface AuthContextValue {
  user: User | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<void>
  signInWithGoogle: () => Promise<void>
  signOut: () => Promise<void>
  switchDemoRole: (role: 'lecturer' | 'student', studentIndex?: number) => void
  isLecturer: boolean
  isStudent: boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const current = authService.getCurrentUser()
    setUser(current)
    setLoading(false)
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    const u = await authService.signInWithEmail(email, password)
    setUser(u)
  }, [])

  const signInWithGoogle = useCallback(async () => {
    const u = await authService.signInWithGoogle()
    setUser(u)
  }, [])

  const signOut = useCallback(async () => {
    await authService.signOut()
    setUser(null)
  }, [])

  const switchDemoRole = useCallback((role: 'lecturer' | 'student', studentIndex = 0) => {
    const u = authService.switchDemoRole(role, studentIndex)
    setUser(u)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        signIn,
        signInWithGoogle,
        signOut,
        switchDemoRole,
        isLecturer: user?.role === 'lecturer',
        isStudent: user?.role === 'student',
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
