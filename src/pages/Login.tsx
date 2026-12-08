import React, { useState } from 'react'
import { useNavigate, Navigate } from 'react-router-dom'
import { GraduationCap, Mail, Chrome } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { useToast } from '../components/ui/Toast'

export function LoginPage() {
  const { user, signIn, signInWithGoogle, loading, demoMode, switchDemoRole } = useAuth()
  const navigate = useNavigate()
  const { toast } = useToast()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  if (!loading && user) return <Navigate to="/dashboard" replace />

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
      toast('Signed in successfully', 'success')
      navigate('/dashboard')
    } catch (err: any) {
      const msg = err?.message || 'Sign in failed'
      setFormError(msg)
      toast(msg, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleGoogle = async () => {
    setFormError(null)
    setSubmitting(true)
    try {
      await signInWithGoogle()
    } catch (err: any) {
      const msg = err?.message || 'Google sign-in failed'
      setFormError(msg)
      toast(msg, 'error')
      setSubmitting(false)
    }
  }

  const quickDemo = (role: 'lecturer' | 'student') => {
    if (!demoMode) return
    switchDemoRole(role)
    toast(`Demo ${role} session`, 'success')
    navigate('/dashboard')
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
            Sign in with your existing LENORY account to join practical classrooms.
          </p>
        </div>
        <p className="text-sm text-brand-200">Same identity as LENORY AI — one account</p>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center lg:text-left">
            <div className="lg:hidden flex items-center justify-center gap-2 mb-6">
              <div className="h-10 w-10 rounded-xl bg-brand-600 flex items-center justify-center">
                <GraduationCap className="h-6 w-6 text-white" />
              </div>
              <span className="text-xl font-bold">LENORY Classroom</span>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Sign in</h2>
            <p className="mt-1 text-slate-500">Use your LENORY account</p>
          </div>

          <form onSubmit={handleEmail} className="space-y-4">
            <Input
              label="Email"
              type="email"
              placeholder="you@university.edu.ng"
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
            <Button type="submit" className="w-full" size="lg" loading={submitting}>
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
            type="button"
          >
            <Chrome className="h-4 w-4" />
            Continue with Google
          </Button>

          {demoMode && (
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
              <p className="text-xs text-amber-600 mb-3 text-center font-medium">
                Demo mode enabled (development only)
              </p>
              <div className="grid grid-cols-2 gap-3">
                <Button variant="secondary" type="button" onClick={() => quickDemo('lecturer')} disabled={submitting}>
                  Demo Lecturer
                </Button>
                <Button variant="secondary" type="button" onClick={() => quickDemo('student')} disabled={submitting}>
                  Demo Student
                </Button>
              </div>
            </div>
          )}

          <p className="text-center text-xs text-slate-400">
            Authentication uses the shared LENORY Supabase project.
          </p>
        </div>
      </div>
    </div>
  )
}
