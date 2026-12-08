/**
 * Shared Supabase client for LENORY CLASSROOM.
 * Uses the SAME Supabase project as LENORY AI (anon key only).
 * Never put SUPABASE_SERVICE_ROLE_KEY in the frontend.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || ''
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

export const hasSupabaseConfig = Boolean(supabaseUrl && supabaseAnonKey)

if (!hasSupabaseConfig) {
  console.warn('[LENORY] Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY — demo mode fallback active')
}

export const supabase: SupabaseClient = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-anon-key',
  {
    auth: {
      persistSession: hasSupabaseConfig,
      autoRefreshToken: hasSupabaseConfig,
      detectSessionInUrl: hasSupabaseConfig,
    },
  }
)

export const isDemoModeEnabled = (): boolean => {
  if (import.meta.env.VITE_ENABLE_DEMO_MODE === 'false') return false
  if (import.meta.env.VITE_ENABLE_DEMO_MODE === 'true') return true
  return !hasSupabaseConfig
}
