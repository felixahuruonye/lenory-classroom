import React, { useEffect, useState } from 'react'
import { useNavigate, useLocation, Navigate } from 'react-router-dom'
import {
  GraduationCap,
  Mail,
  Chrome,
  AlertTriangle,
  UserPlus,
  ExternalLink,
  CheckCircle2,
  LogIn,
  ShieldAlert,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { AuthAccountNotFoundError } from '../services/auth'
import { hasSupabaseConfig } from '../lib/supabase'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Modal } from '../components/ui/Modal'
import { useToast } from '../components/ui/Toast'

export const POST_LOGIN_REDIRECT_KEY = 'lenory_post_login_redirect'

function getSafeTargetPath(location: ReturnType<typeof useLocation>): string {
  const fromState = (location.state as any)?.from
  if (fromState?.pathname) {
    const candidate = `${fromState.pathname}${fromState.search || ''}`
    if (candidate.startsWith('/') && !candidate.startsWith('//') && candidate !== '/login') {
      return candidate
    }
  }
  const params = new URLSearchParams(location.search)
  const redirect = params.get('redirect')
  if (redirect && redirect.startsWith('/') && !redirect.startsWith('//')) {
    return redirect
  }
  const stored = sessionStorage.getItem(POST_LOGIN_REDIRECT_KEY)
  if (stored && stored.startsWith('/') && !stored.startsWith('//')) {
    return stored
  }
  return '/dashboard'
}

export function LoginPage() {
  const { user, signIn, signInWithGoogle, resendVerificationEmail, loading } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const { toast } = useToast()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [signupModalOpen, setSignupModalOpen] = useState(false)
  const [verificationEmail, setVerificationEmail] = useState<string | null>(null)
  const [resendingVerification, setResendingVerification] = useState(false)

  const targetPath = getSafeTargetPath(location)

  useEffect(() => {
    const fromState = (location.state as any)?.from
    if (fromState?.pathname) {
      const candidate = `${fromState.pathname}${fromState.search || ''}`
      if (candidate.startsWith('/') && candidate !== '/login') {
        sessionStorage.setItem(POST_LOGIN_REDIRECT_KEY, candidate)
      }
    }
  }, [location])

  const lenorySignupUrl =
    typeof window !== 'undefined'
      ? `https://lenory-backend.onrender.com/signup?from=classroom&redirect=${encodeURIComponent(
          `${window.location.origin}/login`
        )}`
      : 'https://lenory-backend.onrender.com/signup?from=classroom'

  if (!loading && user) {
    sessionStorage.removeItem(POST_LOGIN_REDIRECT_KEY)
    return <Navigate to={targetPath} replace />
  }

  const handleEmail = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    if (!email.trim()) {
      setFormError('Enter your email address')
      return
    }
    if (!password) {
      setFormError('Enter your password')
      return
    }
    setSubmitting(true)
    try {
      await signIn(email.trim(), password)
      sessionStorage.removeItem(POST_LOGIN_REDIRECT_KEY)
      toast('Signed in successfully', 'success')
      navigate(targetPath, { replace: true })
    } catch (err: any) {
      if (err instanceof AuthAccountNotFoundError || err?.name === 'AuthAccountNotFoundError') {
        setFormError('Account not found on LENORY AI. Please sign up on LENORY AI first.')
        setSignupModalOpen(true)
        return
      }
      const msg = err?.message || 'Sign in failed'
      if (/email not confirmed|email not verified|not confirmed/i.test(msg)) {
        setVerificationEmail(email.trim())
        setFormError(null)
        return
      }
      setFormError(msg)
      toast(msg, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleResendVerification = async () => {
    if (!verificationEmail) return
    setResendingVerification(true)
    try {
      await resendVerificationEmail(verificationEmail)
      toast('Verification email sent. Check your inbox.', 'success')
    } catch (err: any) {
      const msg = err?.message || 'Could not resend verification email'
      setFormError(msg)
      toast(msg, 'error')
    } finally {
      setResendingVerification(false)
    }
  }

  const handleGoogle = async () => {
    setFormError(null)
    setSubmitting(true)
    try {
      if (targetPath && targetPath !== '/dashboard') {
        sessionStorage.setItem(POST_LOGIN_REDIRECT_KEY, targetPath)
      }
      await signInWithGoogle()
    } catch (err: any) {
      const msg = err?.message || 'Google sign-in failed'
      setFormError(msg)
      toast(msg, 'error')
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-brand-700 via-brand-600 to-indigo-800 p-12 flex-col justify-between text-white">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-white/20 flex items-center justify-center">
            <GraduationCap className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xl font-bold">LENORY</span>
            <span className="ml-1 text-brand-200">Classroom</span>
          </div>
        </div>
        <div>
          <h1 className="text-4xl font-bold leading-tight mb-4">
            Live teaching.<br />Synchronized code.<br />Real practical learning.
          </h1>
          <p className="text-brand-100 text-lg max-w-md">
            Sign in with your existing LENORY AI account to join or host practical classrooms.
          </p>
        </div>
        <p className="text-sm text-brand-200">Same identity as LENORY AI — one account</p>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center lg:text-left">
            <div className="lg:hidden flex items-center justify-center gap-2 mb-6">
              <div className="h-10 w-10 rounded-xl bg-brand-600 flex items-center justify-center">
                <GraduationCap className="h-6 w-6 text-white" />
              </div>
              <span className="text-xl font-bold">LENORY Classroom</span>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Sign in</h2>
            <p className="mt-1 text-slate-500">Use your LENORY AI account</p>
          </div>

          {!hasSupabaseConfig && (
            <div
              role="alert"
              className="flex items-start gap-3 p-4 rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800 text-sm text-amber-800 dark:text-amber-200"
            >
              <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Supabase environment variables missing</p>
                <p className="mt-0.5 text-xs opacity-90">
                  Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY and restart/redeploy so authentication can connect.
                </p>
              </div>
            </div>
          )}

          <form onSubmit={handleEmail} className="space-y-4">
            <Input
              label="Email"
              type="email"
              placeholder="you@university.edu"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
            <Input
              label="Password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
            {formError && (
              <p className="text-sm text-red-600 dark:text-red-400" role="alert">
                {formError}
              </p>
            )}
          {verificationEmail && (
            <div role="status" className="rounded-xl border border-amber-300 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800 p-4 space-y-3">
              <div className="flex items-start gap-2">
                <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">Verify your LENORY account</p>
                  <p className="text-xs mt-1 text-amber-800 dark:text-amber-300">
                    This account has not confirmed its email address: {verificationEmail}. Verify it before signing in to Classroom.
                  </p>
                </div>
              </div>
              <Button type="button" className="w-full" onClick={handleResendVerification} loading={resendingVerification}>
                <Mail className="h-4 w-4" /> Resend verification email
              </Button>
              <button type="button" className="w-full text-xs text-slate-600 dark:text-slate-300 underline" onClick={() => setVerificationEmail(null)}>
                I have verified — try signing in again
              </button>
            </div>
          )}
            <Button type="submit" className="w-full" size="lg" loading={submitting} disabled={!hasSupabaseConfig}>
              <Mail className="h-4 w-4" />
              Sign in with Email
            </Button>
          </form>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200 dark:border-slate-700" />
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-3 bg-white dark:bg-slate-950 text-slate-500">or</span>
            </div>
          </div>

          <Button
            variant="outline"
            className="w-full"
            size="lg"
            onClick={handleGoogle}
            loading={submitting}
            disabled={!hasSupabaseConfig}
            type="button"
          >
            <Chrome className="h-4 w-4" />
            Continue with Google
          </Button>

          {/* Direct LENORY AI Sign Up prompt card */}
          <div className="rounded-xl border border-brand-200 dark:border-brand-800 bg-brand-50/70 dark:bg-brand-950/30 p-4 space-y-3 animate-fade-in">
            <div className="flex items-start gap-2.5">
              <UserPlus className="h-5 w-5 text-brand-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  New to LENORY?
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Classroom uses your LENORY AI account. Create your account on LENORY AI first, then log in here with the same email and password.
                </p>
              </div>
            </div>
            <a
              href={lenorySignupUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium px-4 py-2.5 transition-colors"
            >
              <UserPlus className="h-4 w-4" />
              Sign Up On Lenory Ai
              <ExternalLink className="h-3.5 w-3.5 opacity-80" />
            </a>
          </div>

          <p className="text-center text-xs text-slate-400">
            Authentication uses the shared LENORY Supabase project.
          </p>
        </div>
      </div>

      {/* Popup notification card when unknown / unregistered user tries to sign in */}
      <Modal
        open={signupModalOpen}
        onClose={() => setSignupModalOpen(false)}
        title="LENORY AI Account Required"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800">
            <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-sm text-amber-900 dark:text-amber-200">
              <p className="font-semibold">We don&apos;t recognize this email or account yet</p>
              <p className="text-xs mt-1 opacity-90">
                LENORY Classroom only accepts verified LENORY AI accounts. Follow these 3 quick steps:
              </p>
            </div>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
              <div className="h-7 w-7 rounded-full bg-brand-100 dark:bg-brand-900/50 text-brand-700 dark:text-brand-300 flex items-center justify-center shrink-0">
                <UserPlus className="h-4 w-4" />
              </div>
              <div>
                <p className="font-medium">1. Sign up on LENORY AI</p>
                <p className="text-xs text-slate-500">
                  Click the button below to open LENORY AI in a new tab and register your account.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
              <div className="h-7 w-7 rounded-full bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                <CheckCircle2 className="h-4 w-4" />
              </div>
              <div>
                <p className="font-medium">2. Use your email &amp; password</p>
                <p className="text-xs text-slate-500">
                  Complete sign-up on LENORY AI with the email and password you want to use.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
              <div className="h-7 w-7 rounded-full bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 flex items-center justify-center shrink-0">
                <LogIn className="h-4 w-4" />
              </div>
              <div>
                <p className="font-medium">3. Return &amp; log in here</p>
                <p className="text-xs text-slate-500">
                  Come back to Classroom and sign in with that exact LENORY AI email and password.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-1">
            <a
              href={lenorySignupUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium px-4 py-2.5 transition-colors"
            >
              <UserPlus className="h-4 w-4" />
              Sign Up On Lenory Ai
              <ExternalLink className="h-3.5 w-3.5 opacity-80" />
            </a>
            <Button variant="outline" onClick={() => setSignupModalOpen(false)}>
              Back to Login
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
