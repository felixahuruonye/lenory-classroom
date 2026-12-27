import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageLoader } from '../components/ui/Spinner'
import { supabase, hasSupabaseConfig } from '../lib/supabase'
import { authService } from '../services/auth'

export function AuthCallbackPage() {
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function finish() {
      try {
        if (!hasSupabaseConfig) {
          throw new Error('Supabase is not configured')
        }
        const searchParams = new URLSearchParams(window.location.search)
        const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''))
        const oauthError =
          searchParams.get('error_description') ||
          searchParams.get('error') ||
          hashParams.get('error_description') ||
          hashParams.get('error')
        if (oauthError) {
          throw new Error(oauthError)
        }

        const { data, error: sessionError } = await supabase.auth.getSession()
        if (sessionError) throw new Error(sessionError.message)
        let session = data.session
        if (!session) {
          await new Promise((r) => setTimeout(r, 400))
          const again = await supabase.auth.getSession()
          session = again.data.session
          if (!session) throw new Error('No session after authentication callback')
        }
        if (!session.user.email_confirmed_at) {
          throw new Error('Your LENORY email is not verified yet. Return to sign in and request a new verification email.')
        }
        await authService.fetchProfile()
        const savedRedirect = sessionStorage.getItem('lenory_post_login_redirect')
        sessionStorage.removeItem('lenory_post_login_redirect')
        const nextPath =
          savedRedirect && savedRedirect.startsWith('/') && !savedRedirect.startsWith('//')
            ? savedRedirect
            : '/dashboard'
        if (!cancelled) navigate(nextPath, { replace: true })
      } catch (e: any) {
        if (!cancelled) {
          setError(e?.message || 'Authentication failed')
          setTimeout(() => navigate('/login', { replace: true }), 2500)
        }
      }
    }

    finish()
    return () => {
      cancelled = true
    }
  }, [navigate])

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-3 px-4">
      <PageLoader />
      <p className="text-sm text-slate-500">{error ? error : 'Completing sign-in...'}</p>
    </div>
  )
}
