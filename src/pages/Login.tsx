import React, { useState } from 'react'
import { useNavigate, Navigate } from 'react-router-dom'
import { GraduationCap, Mail, Lock, Chrome } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { useToast } from '../components/ui/Toast'

export function LoginPage() {
  const { user, signIn, signInWithGoogle, loading } = useAuth()
  const navigate = useNavigate()
  const { toast } = useToast()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!loading && user) return <Navigate to="/dashboard" replace />

  const handleEmail = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email) {
      toast('Enter an email address', 'error')
      return
    }
    setSubmitting(true)
    try {
      await signIn(email, password || 'demo')
      toast('Signed in successfully', 'success')
      navigate('/dashboard')
    } catch {
      toast('Sign in failed', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const handleGoogle = async () => {
    setSubmitting(true)
    try {
      await signInWithGoogle()
      toast('Signed in with Google', 'success')
      navigate('/dashboard')
    } catch {
      toast('Google sign-in failed', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const quickLogin = async (role: 'lecturer' | 'student') => {
    setSubmitting(true)
    const demoEmail =
      role === 'lecturer' ? 'adeola.okonkwo@unilag.edu.ng' : 'chioma.eze@student.unilag.edu.ng'
    await signIn(demoEmail, 'demo')
    toast(`Signed in as demo ${role}`, 'success')
    navigate('/dashboard')
    setSubmitting(false)
  }

  return (
    <div className="min-h-screen flex">
      {/* Brand panel */}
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
            Share your screen and source code with students in real time — whether they are on laptops or phones.
          </p>
        </div>
        <p className="text-sm text-brand-200">Part of the LENORY education platform</p>
      </div>

      {/* Form */}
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
              label="Email or LENORY ID"
              type="text"
              placeholder="you@university.edu.ng"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
            <Input
              label="Password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              hint="Demo mode: any password works"
            />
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

          <Button variant="outline" className="w-full" size="lg" onClick={handleGoogle} loading={submitting}>
            <Chrome className="h-4 w-4" />
            Continue with Google
          </Button>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <p className="text-xs text-slate-500 mb-3 text-center">Quick demo access</p>
            <div className="grid grid-cols-2 gap-3">
              <Button variant="secondary" onClick={() => quickLogin('lecturer')} disabled={submitting}>
                Demo Lecturer
              </Button>
              <Button variant="secondary" onClick={() => quickLogin('student')} disabled={submitting}>
                Demo Student
              </Button>
            </div>
          </div>

          <p className="text-center text-xs text-slate-400">
            Authentication will use the shared LENORY Supabase project.
          </p>
        </div>
      </div>
    </div>
  )
}
