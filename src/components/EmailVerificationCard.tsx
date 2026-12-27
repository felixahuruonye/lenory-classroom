import React, { useState } from 'react'
import { Mail, RefreshCw, LogOut, ShieldCheck } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'

export function EmailVerificationCard({ email }: { email?: string | null }) {
  const { resendVerificationEmail, refreshEmailVerification, signOut } = useAuth()
  const [resending, setResending] = useState(false)
  const [checking, setChecking] = useState(false)
  const [message, setMessage] = useState('')

  const resend = async () => {
    if (!email) {
      setMessage('Sign out and sign in again with your LENORY email address.')
      return
    }
    setResending(true)
    setMessage('')
    try {
      await resendVerificationEmail(email)
      setMessage('A new verification email has been sent. Check your inbox and spam folder.')
    } catch (error: any) {
      setMessage(error?.message || 'Could not send the verification email. Please try again.')
    } finally {
      setResending(false)
    }
  }

  const check = async () => {
    setChecking(true)
    setMessage('')
    try {
      const verified = await refreshEmailVerification()
      setMessage(verified ? 'Email verified. Loading your classroom…' : 'Your email is not verified yet. Open the link in your inbox, then check again.')
    } catch (error: any) {
      setMessage(error?.message || 'Could not refresh verification status.')
    } finally {
      setChecking(false)
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-5">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xl space-y-5">
        <div className="mx-auto h-14 w-14 rounded-2xl bg-brand-100 dark:bg-brand-900/40 flex items-center justify-center">
          <ShieldCheck className="h-7 w-7 text-brand-700 dark:text-brand-300" />
        </div>
        <div className="text-center space-y-2">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">Verify your LENORY account</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            You must verify your email address before you can continue to LENORY Classroom.
          </p>
          {email && <p className="text-sm font-semibold text-brand-700 dark:text-brand-300 break-all">{email}</p>}
        </div>
        <div className="space-y-3">
          <button type="button" onClick={resend} disabled={resending || !email} className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-semibold px-4 py-3">
            <Mail className="h-4 w-4" /> {resending ? 'Sending…' : 'Resend verification email'}
          </button>
          <button type="button" onClick={check} disabled={checking} className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 px-4 py-3 font-medium">
            <RefreshCw className="h-4 w-4" /> {checking ? 'Checking…' : 'I have verified — check again'}
          </button>
          <button type="button" onClick={() => signOut()} className="w-full inline-flex items-center justify-center gap-2 text-sm text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 py-2">
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
        {message && <p role="status" className="text-sm text-center text-slate-600 dark:text-slate-300">{message}</p>}
      </section>
    </main>
  )
}
