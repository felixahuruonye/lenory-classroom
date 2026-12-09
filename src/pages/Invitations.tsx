import React, { useEffect, useState } from 'react'
import { Mail, Check, X, AlertCircle } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { classroomService } from '../services/classroom'
import type { Invitation } from '../types'
import { Card, CardContent } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { PageLoader } from '../components/ui/Spinner'
import { EmptyState } from '../components/ui/EmptyState'
import { useToast } from '../components/ui/Toast'
import { formatDate } from '../lib/utils'
import { Link } from 'react-router-dom'

export function InvitationsPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [invitations, setInvitations] = useState<Invitation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    setLoading(true)
    setError(null)
    classroomService
      .getInvitations(user?.id)
      .then((inv) => {
        if (mounted) setInvitations(inv)
      })
      .catch((err: any) => {
        if (mounted) {
          setInvitations([])
          setError(err?.message || 'Unable to load invitations.')
        }
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [user])

  const accept = async (id: string) => {
    try {
      await classroomService.acceptInvitation(id)
      setInvitations((list) =>
        list.map((i) => (i.id === id ? { ...i, status: 'accepted' as const } : i))
      )
      toast('Invitation accepted', 'success')
    } catch (err: any) {
      toast(err?.message || 'Failed to accept invitation', 'error')
    }
  }

  const decline = async (id: string) => {
    try {
      await classroomService.declineInvitation(id)
      setInvitations((list) =>
        list.map((i) => (i.id === id ? { ...i, status: 'declined' as const } : i))
      )
      toast('Invitation declined', 'info')
    } catch (err: any) {
      toast(err?.message || 'Failed to decline invitation', 'error')
    }
  }

  if (loading) return <PageLoader />

  const pending = invitations.filter((i) => i.status === 'pending')
  const others = invitations.filter((i) => i.status !== 'pending')

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 p-4 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-sm text-amber-800 dark:text-amber-200"
        >
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-medium">Unable to fetch invitations</p>
            <p className="text-xs mt-0.5 opacity-90">{error}</p>
          </div>
        </div>
      )}
      <div>
        <h1 className="text-2xl font-bold">Invitations</h1>
        <p className="text-slate-500 mt-1">Classroom invitations from lecturers</p>
      </div>

      {invitations.length === 0 ? (
        <EmptyState
          icon={<Mail className="h-12 w-12" />}
          title="No invitations"
          description="When a lecturer invites you, it will appear here."
        />
      ) : (
        <div className="space-y-4">
          {pending.length > 0 && (
            <>
              <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide">Pending</h2>
              {pending.map((inv) => (
                <Card key={inv.id}>
                  <CardContent className="py-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <p className="font-semibold">{inv.classroomName}</p>
                        <p className="text-sm text-slate-500 mt-0.5">
                          {inv.subject} · {inv.lecturerName}
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                          Expires {formatDate(inv.expiresAt)}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => accept(inv.id)}>
                          <Check className="h-4 w-4" /> Accept
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => decline(inv.id)}>
                          <X className="h-4 w-4" /> Decline
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </>
          )}

          {others.length > 0 && (
            <>
              <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mt-6">History</h2>
              {others.map((inv) => (
                <Card key={inv.id} className="opacity-80">
                  <CardContent className="py-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-medium">{inv.classroomName}</p>
                      <p className="text-sm text-slate-500">{inv.lecturerName}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          inv.status === 'accepted'
                            ? 'success'
                            : inv.status === 'declined'
                            ? 'danger'
                            : 'default'
                        }
                      >
                        {inv.status}
                      </Badge>
                      {inv.status === 'accepted' && (
                        <Link to={`/classrooms/${inv.classroomId}`}>
                          <Button size="sm" variant="ghost">
                            Open
                          </Button>
                        </Link>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  )
}
