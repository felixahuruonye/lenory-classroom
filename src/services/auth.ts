/**
 * Authentication service — LENORY shared Supabase project.
 * Real Supabase authentication only (no demo mode or mock fallback).
 */
import type { User } from '../types'
import { mapLenoryProfile } from '../types'
import { supabase, hasSupabaseConfig } from '../lib/supabase'
import { api, ApiError } from '../lib/apiClient'

export interface AuthService {
  getSessionAccessToken(): Promise<string | null>
  fetchProfile(): Promise<User | null>
  signInWithEmail(email: string, password: string): Promise<User>
  signInWithGoogle(): Promise<void>
  signOut(): Promise<void>
}

function userFromSupabaseAuthUser(authUser: any): User {
  const meta = authUser?.user_metadata || {}
  const full = meta.full_name || meta.name || ''
  const parts = String(full).split(' ')
  return mapLenoryProfile({
    id: authUser.id,
    email: authUser.email,
    firstName: parts[0] || meta.firstName || '',
    lastName: parts.slice(1).join(' ') || meta.lastName || '',
    profileImageUrl: meta.avatar_url || meta.picture || null,
    role: 'student',
    subscriptionTier: 'free',
    lenoryId: meta.lenory_id || null,
  })
}

async function loadProfileFromApi(sessionUser?: any): Promise<User | null> {
  try {
    const data = await api.get<any>('/api/auth/user')
    if (data?.id) return mapLenoryProfile(data)
    return sessionUser ? userFromSupabaseAuthUser(sessionUser) : null
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      // Only treat as signed-out if Supabase itself no longer has a valid user
      const { data } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }))
      if (!data?.user) return null
      return userFromSupabaseAuthUser(data.user)
    }
    const { data } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }))
    if (data?.user) return userFromSupabaseAuthUser(data.user)
    return sessionUser ? userFromSupabaseAuthUser(sessionUser) : null
  }
}

class SupabaseAuthService implements AuthService {
  async getSessionAccessToken(): Promise<string | null> {
    if (!hasSupabaseConfig) return null
    const { data } = await supabase.auth.getSession()
    return data.session?.access_token ?? null
  }

  async fetchProfile(): Promise<User | null> {
    if (!hasSupabaseConfig) return null
    const { data } = await supabase.auth.getSession()
    if (!data.session?.user) return null
    return loadProfileFromApi(data.session.user)
  }

  async signInWithEmail(email: string, password: string): Promise<User> {
    if (!hasSupabaseConfig) {
      throw new Error('Supabase authentication is not configured (missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY).')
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
      throw new Error('Google sign-in requires VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.')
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
    if (hasSupabaseConfig) {
      await supabase.auth.signOut()
    }
  }
}

export const authService: AuthService = new SupabaseAuthService()
