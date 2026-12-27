import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { PageLoader } from './ui/Spinner'
import { EmailVerificationCard } from './EmailVerificationCard'

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading, emailVerified, authEmail } = useAuth()
  const location = useLocation()

  if (loading) return <PageLoader />
  if (emailVerified === false) return <EmailVerificationCard email={authEmail} />
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />
  return <>{children}</>
}
