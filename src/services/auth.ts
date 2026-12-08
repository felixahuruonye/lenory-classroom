/**
 * Authentication service — LENORY shared Supabase project.
 * Production: real Supabase only (no mock fallback).
 * Demo personas: only when VITE_ENABLE_DEMO_MODE=true.
 */
import type { User } from '../types'
import { mapLenoryProfile } from '../types'
import { supabase, hasSupabaseConfig, isDemoModeEnabled } from '../lib/supabase'
import { api, ApiError } from '../lib/apiClient'
import { DEMO_LECTURER, DEMO_STUDENTS } from '../data/mock'

const DEMO_STORAGE_KEY = 'lenory_classroom_demo_user'

export interface AuthService {
  getSessionAccessToken(): Promise<string | null>
  fetchProfile(): Promise<User | null>
  signInWithEmail(email: string, password: string): Promise<User>
  signInWithGoogle(): Promise<void>
  signOut(): Promise<void>
  switchDemoRole?(role: 'lecturer' | 'student', studentIndex?: number): User
  isDemoMode(): boolean
}

async function loadProfileFromApi(): Promise<User | null> {
  try {
    const data = await api.get<any>('/api/auth/user')
    if (data?.id) return mapLenoryProfile(data)
    return null
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) return null
    const { data } = await supabase.auth.getUser()
    if (!data.user) return null
    const meta = data.user.user_metadata || {}
    const full = meta.full_name || meta.name || ''
    const parts = String(full).split(' ')
    return mapLenoryProfile({
      id: data.user.id,
      email: data.user.email,
      firstName: parts[0] || meta.firstName || '',
      lastName: parts.slice(1).join(' ') || meta.lastName || '',
      profileImageUrl: meta.avatar_url || meta.picture || null,
      role: 'student',
      subscriptionTier: 'free',
      lenoryId: meta.lenory_id || null,
    })
  }
}

class SupabaseAuthService implements AuthService {
  isDemoMode(): boolean {
    return isDemoModeEnabled()
  }

  async getSessionAccessToken(): Promise<string | null> {
    if (!hasSupabaseConfig) return null
    const { data } = await supabase.auth.getSession()
    return data.session?.access_token ?? null
  }

  async fetchProfile(): Promise<User | null> {
    if (isDemoModeEnabled()) {
      try {
        const raw = localStorage.getItem(DEMO_STORAGE_KEY)
        if (raw) return JSON.parse(raw) as User
      } catch {
        /* ignore */
      }
    }
    if (!hasSupabaseConfig) return null
    const { data } = await supabase.auth.getSession()
    if (!data.session?.user) return null
    return loadProfileFromApi()
  }

  async signInWithEmail(email: string, password: string): Promise<User> {
    if (!hasSupabaseConfig) {
      if (!isDemoModeEnabled()) {
        throw new Error('Supabase authentication is not configured')
      }
      const normalized = email.trim().toLowerCase()
      const user =
        normalized.includes('adeola') || normalized.includes('lecturer')
          ? DEMO_LECTURER
          : DEMO_STUDENTS.find((s) => s.email.toLowerCase() === normalized) || DEMO_STUDENTS[0]
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(user))
      return user
    }
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    if (error) {
      throw new Error(error.message || 'Invalid login credentials')
    }
    if (!data.session?.user) {
      throw new Error('Sign-in failed — no session returned')
    }
    const profile = await loadProfileFromApi()
    if (!profile) {
      return mapLenoryProfile({
        id: data.user!.id,
        email: data.user!.email,
        role: 'student',
      })
    }
    return profile
  }

  async signInWithGoogle(): Promise<void> {
    if (!hasSupabaseConfig) {
      throw new Error('Google sign-in requires Supabase configuration. Use Demo Lecturer or Demo Student below.')
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    })
    if (error) {
      throw new Error(error.message || 'Google sign-in failed')
    }
  }

  async signOut(): Promise<void> {
    if (isDemoModeEnabled()) {
      localStorage.removeItem(DEMO_STORAGE_KEY)
    }
    if (hasSupabaseConfig) {
      await supabase.auth.signOut()
    }
  }

  switchDemoRole(role: 'lecturer' | 'student', studentIndex = 0): User {
    if (!isDemoModeEnabled()) {
      throw new Error('Demo mode is disabled')
    }
    const user =
      role === 'lecturer'
        ? DEMO_LECTURER
        : DEMO_STUDENTS[studentIndex % DEMO_STUDENTS.length]
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(user))
    return user
  }
}

export const authService: AuthService = new SupabaseAuthService()
