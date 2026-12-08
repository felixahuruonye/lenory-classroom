/**
 * Shared Supabase client for LENORY CLASSROOM.
 * Uses the SAME Supabase project as LENORY AI (anon key only).
 * Never put SUPABASE_SERVICE_ROLE_KEY in the frontend.
 */
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || ''
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY')
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})

export const isDemoModeEnabled = (): boolean =>
  import.meta.env.VITE_ENABLE_DEMO_MODE === 'true'
