import React, { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { PageLoader } from '../components/ui/Spinner'
import { useAuth } from '../contexts/AuthContext'

/**
 * OAuth callback route.
 * In production this will exchange the Supabase Auth code/token.
 * Mock: redirect to dashboard if already signed in, else login.
 */
export function AuthCallbackPage() {
  const { user, loading } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (loading) return
    navigate(user ? '/dashboard' : '/login', { replace: true })
  }, [user, loading, navigate])

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-3">
      <PageLoader />
      <p className="text-sm text-slate-500">Completing sign-in...</p>
    </div>
  )
}
