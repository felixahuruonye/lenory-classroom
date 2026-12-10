import React, { useEffect, useState } from 'react'
import { useSearchParams, Link, useNavigate } from 'react-router-dom'
import { Mail, Check, X, AlertCircle, Globe, Link2, Calendar, ArrowRight } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useBackendStatus } from '../contexts/BackendStatusContext'
import { classroomService } from '../services/classroom'
import type { Classroom, Invitation, PracticalSession } from '../types'
import { Card, CardContent } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { PageLoader } from '../components/ui/Spinner'
import { EmptyState } from '../components/ui/EmptyState'
import { useToast } from '../components/ui/Toast'
import { formatDate, formatTime } from '../lib/utils'

type PublicClassroomItem = Classroom & {
  isJoined?: boolean
  scheduledSessions?: PracticalSession[]
}

export function InvitationsPage() {
  const { user } = useAuth()
  const { readyVersion } = useBackendStatus()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const joinClassroomId = searchParams.get('join') || searchParams.get('classroom') || ''

  const [invitations, setInvitations] = useState<Invitation[]>([])
  const [publicClassrooms, setPublicClassrooms] = useState<PublicClassroomItem[]>([])
  const [linkPreview, setLinkPreview] = useState<{
    classroom: Classroom
    scheduledSessions: PracticalSession[]
    isMember: boolean
  } | null>(null)
  const [joiningId, setJoiningId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    async function load() {
      setLoading(true)
      setError(null)
      try {
        const [inv, pub, preview] = await Promise.all([
          classroomService.getInvitations(user?.id),
          classroomService.getPublicClassrooms().catch(() => [] as PublicClassroomItem[]),
          joinClassroomId
            ? classroomService.getClassroomPreview(joinClassroomId).catch(() => null)
            : Promise.resolve(null),
        ])
        if (!mounted) return
        setInvitations(inv)
        setPublicClassrooms(pub)
        setLinkPreview(preview)
      } catch (err: any) {
        if (!mounted) return
        setInvitations([])
        setError(err?.message || 'Unable to load invitations.')
      } finally {
        if (mounted) setLoading(false)
      }
    }
    load()
    return () => {
      mounted = false
    }
  }, [user, joinClassroomId, readyVersion])

  const accept = async (id: string, classroomId?: string) => {
    setJoiningId(id)
    try {
      await classroomService.acceptInvitation(id)
      setInvitations((list) =>
        list.map((i) => (i.id === id ? { ...i, status: 'accepted' as const } : i))
      )
      toast('Joined classroom successfully', 'success')
      if (classroomId) {
        navigate(`/classrooms/${classroomId}`)
      }
    } catch (err: any) {
      toast(err?.message || 'Failed to accept invitation', 'error')
    } finally {
      setJoiningId(null)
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

  const handleJoinClassroom = async (classroomId: string, viaLink: boolean) => {
    setJoiningId(classroomId)
    try {
      const pendingMatch = invitations.find(
        (i) => i.classroomId === classroomId && i.status === 'pending'
      )
      if (pendingMatch) {
        await accept(pendingMatch.id, classroomId)
        return
      }
      await classroomService.joinClassroomByLink(classroomId, { viaLink })
      toast('Joined classroom successfully', 'success')
      if (viaLink) {
        setSearchParams({})
      }
      navigate(`/classrooms/${classroomId}`)
    } catch (err: any) {
      toast(err?.message || 'Unable to join classroom', 'error')
    } finally {
      setJoiningId(null)
    }
  }

  if (loading) return <PageLoader />

  const pending = invitations.filter((i) => i.status === 'pending')
  const others = invitations.filter((i) => i.status !== 'pending')
  const linkPendingInvite = joinClassroomId
    ? pending.find((i) => i.classroomId === joinClassroomId)
    : undefined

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
        <p className="text-slate-500 mt-1">
          Join invited private classrooms or explore open public classrooms
        </p>
      </div>

      {/* Direct Join-by-Link Classroom Card (?join=...) */}
      {joinClassroomId && (
        <Card className="border-brand-300 dark:border-brand-700 bg-brand-50/50 dark:bg-brand-950/20">
          <CardContent className="py-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-xl bg-brand-600 text-white flex items-center justify-center shrink-0">
                  <Link2 className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="brand">Invited</Badge>
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {linkPreview?.classroom.name || linkPendingInvite?.classroomName || 'Classroom Invitation Link'}
                    </p>
                  </div>
                  {(linkPreview?.classroom || linkPendingInvite) && (
                    <p className="text-sm text-slate-500 mt-0.5">
                      {linkPreview?.classroom.subject || linkPendingInvite?.subject} ·{' '}
                      {linkPreview?.classroom.lecturerName || linkPendingInvite?.lecturerName}
                    </p>
                  )}
                </div>
              </div>

              {linkPreview?.isMember ? (
                <Link to={`/classrooms/${joinClassroomId}`}>
                  <Button size="sm">
                    Open Classroom <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              ) : (
                <Button
                  size="sm"
                  loading={joiningId === joinClassroomId || joiningId === linkPendingInvite?.id}
                  onClick={() => handleJoinClassroom(joinClassroomId, true)}
                >
                  <Check className="h-4 w-4" /> Join Classroom
                </Button>
              )}
            </div>

            {linkPreview && linkPreview.scheduledSessions.length > 0 && (
              <div className="pt-2 border-t border-brand-200/70 dark:border-brand-800/60 space-y-1.5">
                <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Scheduled classes inside this classroom:
                </p>
                {linkPreview.scheduledSessions.slice(0, 3).map((s) => (
                  <div key={s.id} className="flex items-center justify-between text-xs text-slate-500">
                    <span className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-brand-600" /> {s.title}
                    </span>
                    <span>
                      {formatDate(s.scheduledAt)} · {formatTime(s.scheduledAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Pending Email Invitations */}
      {pending.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide">
            Your Invitations
          </h2>
          {pending.map((inv) => (
            <Card key={inv.id}>
              <CardContent className="py-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="brand">Invited</Badge>
                      <p className="font-semibold">{inv.classroomName}</p>
                    </div>
                    <p className="text-sm text-slate-500 mt-1">
                      {inv.subject} · {inv.lecturerName}
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      Expires {formatDate(inv.expiresAt)}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      loading={joiningId === inv.id}
                      onClick={() => accept(inv.id, inv.classroomId)}
                    >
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
        </div>
      )}

      {/* Public Classrooms */}
      {publicClassrooms.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide flex items-center gap-1.5">
            <Globe className="h-4 w-4 text-brand-600" />
            Public Classrooms
          </h2>
          {publicClassrooms.map((c) => (
            <Card key={c.id}>
              <CardContent className="py-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="success">Public</Badge>
                      <p className="font-semibold">{c.name}</p>
                    </div>
                    <p className="text-sm text-slate-500 mt-1">
                      {c.courseCode ? `${c.courseCode} · ` : ''}
                      {c.subject} · {c.lecturerName}
                    </p>
                  </div>
                  {c.isJoined ? (
                    <Link to={`/classrooms/${c.id}`}>
                      <Button size="sm" variant="outline">
                        Open Classroom <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                  ) : (
                    <Button
                      size="sm"
                      loading={joiningId === c.id}
                      onClick={() => handleJoinClassroom(c.id, false)}
                    >
                      Join Classroom
                    </Button>
                  )}
                </div>
                {c.scheduledSessions && c.scheduledSessions.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1">
                    {c.scheduledSessions.slice(0, 2).map((s) => (
                      <div key={s.id} className="flex items-center justify-between text-xs text-slate-500">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-brand-600" /> {s.title}
                        </span>
                        <span>
                          {formatDate(s.scheduledAt)} · {formatTime(s.scheduledAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {!joinClassroomId && invitations.length === 0 && publicClassrooms.length === 0 && (
        <EmptyState
          icon={<Mail className="h-12 w-12" />}
          title="No invitations yet"
          description="When a lecturer invites your email, shares a private classroom link, or publishes a public classroom, it will appear here."
        />
      )}

      {others.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-500 uppercase tracking-wide mt-6">
            History
          </h2>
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
        </div>
      )}
    </div>
  )
}
