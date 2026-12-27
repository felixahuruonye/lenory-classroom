/**
 * Authentication service — LENORY shared Supabase project.
 * Real Supabase authentication only (no demo mode or mock fallback).
 */
import type { User } from '../types'
import { mapLenoryProfile } from '../types'
import { supabase, hasSupabaseConfig } from '../lib/supabase'
import { api, ApiError } from '../lib/apiClient'

export class AuthAccountNotFoundError extends Error {
  constructor(message = 'This email is not registered on LENORY AI.') {
    super(message)
    this.name = 'AuthAccountNotFoundError'
  }
}

export interface AuthService {
  getSessionAccessToken(): Promise<string | null>
  fetchProfile(): Promise<User | null>
  checkLenoryEmail(email: string): Promise<{ exists: boolean | null }>
  signInWithEmail(email: string, password: string): Promise<User>
  signInWithGoogle(): Promise<void>
  resendVerificationEmail(email: string): Promise<void>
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
    if (!data.session?.user || !data.session.user.email_confirmed_at) return null
    return loadProfileFromApi(data.session.user)
  }

  async checkLenoryEmail(email: string): Promise<{ exists: boolean | null }> {
    const clean = email.trim().toLowerCase()
    if (!clean) return { exists: null }
    try {
      const controller = new AbortController()
      const timeout = window.setTimeout(() => controller.abort(), 6000)
      try {
        const res = await api.post<{ exists?: boolean }>(
          '/api/auth/check-email',
          { email: clean },
          { auth: false, signal: controller.signal }
        )
        return { exists: Boolean(res?.exists) }
      } finally {
        window.clearTimeout(timeout)
      }
    } catch {
      return { exists: null }
    }
  }

  async signInWithEmail(email: string, password: string): Promise<User> {
    if (!hasSupabaseConfig) {
      throw new Error('Supabase authentication is not configured (missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY).')
    }
    const cleanEmail = email.trim()

    // Check against LENORY AI Supabase Auth before signing in when backend is awake
    const preCheck = await this.checkLenoryEmail(cleanEmail)
    if (preCheck.exists === false) {
      throw new AuthAccountNotFoundError()
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    })
    if (error) {
      const msg = (error.message || '').toLowerCase()
      if (preCheck.exists === null && msg.includes('invalid login credentials')) {
        // Unknown account or wrong password when backend check timed out
        throw new AuthAccountNotFoundError(
          'We could not find or verify this account on LENORY AI.'
        )
      }
      if (preCheck.exists === true && msg.includes('invalid login credentials')) {
        throw new Error('Incorrect password for your LENORY AI account. Please check your password and try again.')
      }
      throw new Error(error.message || 'Invalid login credentials')
    }
    if (!data.session?.user) {
      throw new Error('Sign-in failed — no session returned')
    }
    const profile = await loadProfileFromApi(data.session.user)
    if (!profile) {
      return userFromSupabaseAuthUser(data.user)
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

  async resendVerificationEmail(email: string): Promise<void> {
    if (!hasSupabaseConfig) throw new Error('Supabase authentication is not configured.')
    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail) throw new Error('Enter the email address for your LENORY account.')
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: cleanEmail,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    })
    if (error) throw new Error(error.message || 'Could not resend the verification email.')
  }

  async signOut(): Promise<void> {
    if (hasSupabaseConfig) {
      await supabase.auth.signOut()
    }
  }
}

export const authService: AuthService = new SupabaseAuthService()
