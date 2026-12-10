import React, { useEffect, useState } from 'react'
import { useParams, Link, useSearchParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Calendar,
  FileText,
  Radio,
  Plus,
  Mail,
  Trash2,
  Play,
  Clock,
  Download,
  Link as LinkIcon,
  CheckCircle2,
  Copy,
  Loader2,
  ExternalLink,
  CreditCard,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useBackendStatus } from '../contexts/BackendStatusContext'
import { authService } from '../services/auth'
import { classroomService } from '../services/classroom'
import type {
  Classroom,
  ClassroomMember,
  PracticalSession,
  ClassroomFile,
  Invitation,
  AttendanceRecord,
} from '../types'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Input } from '../components/ui/Input'
import { Modal } from '../components/ui/Modal'
import { PageLoader } from '../components/ui/Spinner'
import { EmptyState } from '../components/ui/EmptyState'
import { useToast } from '../components/ui/Toast'
import { formatDate, formatTime, formatRelative, cn } from '../lib/utils'

const TABS = ['overview', 'students', 'sessions', 'files', 'attendance', 'settings'] as const
type Tab = (typeof TABS)[number]

export function ClassroomDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = (searchParams.get('tab') as Tab) || 'overview'
  const { user } = useAuth()
  const { readyVersion } = useBackendStatus()
  const { toast } = useToast()

  const [classroom, setClassroom] = useState<Classroom | null>(null)
  const [memberRole, setMemberRole] = useState<string | null>(null)
  const [members, setMembers] = useState<ClassroomMember[]>([])
  const [sessions, setSessions] = useState<PracticalSession[]>([])
  const [files, setFiles] = useState<ClassroomFile[]>([])
  const [invitations, setInvitations] = useState<Invitation[]>([])
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [emailCheckState, setEmailCheckState] = useState<'idle' | 'checking' | 'verified' | 'not-found'>('idle')
  const [inviting, setInviting] = useState(false)
  const [startingClass, setStartingClass] = useState(false)
  const [sessionTitle, setSessionTitle] = useState('')
  const [sessionDate, setSessionDate] = useState('')
  const [editName, setEditName] = useState('')
  const [editCourseCode, setEditCourseCode] = useState('')
  const [savingSettings, setSavingSettings] = useState(false)

  useEffect(() => {
    if (!id) return
    let mounted = true
    async function load() {
      setLoading(true)
      setLoadError(null)
      try {
        const [c, membership, m, s, f, inv] = await Promise.all([
          classroomService.getClassroom(id!),
          classroomService.getMembership(id!).catch(() => null),
          classroomService.getMembers(id!),
          classroomService.getSessions(id!),
          classroomService.getFiles(id!).catch(() => [] as ClassroomFile[]),
          classroomService.getInvitations(undefined, id!).catch(() => [] as Invitation[]),
        ])
        if (!mounted) return
        setClassroom(c)
        setEditName(c?.name || '')
        setEditCourseCode(c?.courseCode || '')
        setMemberRole(membership?.role ?? null)
        setMembers(m.filter((x) => x.status === 'active'))
        setSessions(s)
        setFiles(f)
        setInvitations(inv)
        const targetAttendanceSession = s.find((x) => x.status === 'ended') || s.find((x) => x.status === 'live')
        if (targetAttendanceSession) {
          const att = await classroomService.getAttendance(targetAttendanceSession.id).catch(() => [])
          if (mounted) setAttendance(att)
        }
      } catch (err: any) {
        if (!mounted) return
        setClassroom(null)
        setLoadError(err?.message || 'Unable to load classroom details.')
      } finally {
        if (mounted) setLoading(false)
      }
    }
    load()
    return () => {
      mounted = false
    }
  }, [id, readyVersion])

  // Auto-verify invited email against Supabase Auth while typing
  useEffect(() => {
    const trimmed = inviteEmail.trim()
    if (!inviteOpen || !trimmed || !trimmed.includes('@') || !trimmed.includes('.')) {
      setEmailCheckState('idle')
      return
    }
    let cancelled = false
    setEmailCheckState('checking')
    const timer = window.setTimeout(async () => {
      const res = await authService.checkLenoryEmail(trimmed)
      if (cancelled) return
      if (res.exists === true) setEmailCheckState('verified')
      else if (res.exists === false) setEmailCheckState('not-found')
      else setEmailCheckState('idle')
    }, 450)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [inviteEmail, inviteOpen])

  const isLecturer =
    memberRole === 'owner' ||
    memberRole === 'co-lecturer' ||
    (Boolean(user?.id) && classroom?.lecturerId === user?.id)

  const setTab = (t: Tab) => setSearchParams({ tab: t })

  const joinUrl = classroom ? `${window.location.origin}/invitations?join=${classroom.id}` : ''

  const copyPrivateLink = () => {
    if (!joinUrl) return
    navigator.clipboard?.writeText(joinUrl)
    toast('Classroom join link copied', 'success')
  }

  const handleInvite = async () => {
    const cleanEmail = inviteEmail.trim().toLowerCase()
    if (!classroom || !cleanEmail) {
      toast('Enter the student email address', 'error')
      return
    }
    setInviting(true)
    try {
      await classroomService.createInvitation({
        classroomId: classroom.id,
        email: cleanEmail,
      })
      const inv = await classroomService.getInvitations(undefined, classroom.id)
      setInvitations(inv)
      toast(
        emailCheckState === 'verified'
          ? 'Invitation created for verified LENORY user'
          : 'Invitation created — share the join link so they can sign up on LENORY AI and join',
        'success'
      )
      setInviteOpen(false)
      setInviteEmail('')
      setEmailCheckState('idle')
    } catch (err: any) {
      toast(err?.message || 'Failed to send invitation', 'error')
    } finally {
      setInviting(false)
    }
  }

  const handleSchedule = async () => {
    if (!classroom || !sessionTitle || !sessionDate) {
      toast('Title and date are required', 'error')
      return
    }
    try {
      await classroomService.scheduleSession({
        classroomId: classroom.id,
        title: sessionTitle,
        subject: classroom.subject,
        scheduledAt: new Date(sessionDate).toISOString(),
      })
      const s = await classroomService.getSessions(classroom.id)
      setSessions(s)
      toast('Session scheduled', 'success')
      setScheduleOpen(false)
      setSessionTitle('')
      setSessionDate('')
    } catch (err: any) {
      toast(err?.message || 'Failed to schedule session', 'error')
    }
  }

  const handleStart = async (sessionId: string) => {
    try {
      await classroomService.startSession(sessionId)
      toast('Class started', 'success')
      navigate(`/classrooms/${id}/live?session=${sessionId}`)
    } catch (err: any) {
      toast(err?.message || 'Failed to start class', 'error')
    }
  }

  const handleStartClassNow = async () => {
    if (!classroom) return
    const existingLive = sessions.find((s) => s.status === 'live')
    if (existingLive) {
      navigate(`/classrooms/${classroom.id}/live?session=${existingLive.id}`)
      return
    }
    const nextScheduled = sessions.find((s) => s.status === 'scheduled')
    setStartingClass(true)
    try {
      if (nextScheduled) {
        await classroomService.startSession(nextScheduled.id)
        toast('Class started', 'success')
        navigate(`/classrooms/${classroom.id}/live?session=${nextScheduled.id}`)
        return
      }
      const created = await classroomService.scheduleSession({
        classroomId: classroom.id,
        title: `${classroom.name} — Live Class`,
        subject: classroom.subject,
        scheduledAt: new Date().toISOString(),
      })
      await classroomService.startSession(created.id)
      toast('Class started', 'success')
      navigate(`/classrooms/${classroom.id}/live?session=${created.id}`)
    } catch (err: any) {
      toast(err?.message || 'Failed to start class', 'error')
    } finally {
      setStartingClass(false)
    }
  }

  const handleRemove = async (memberId: string) => {
    if (!id) return
    try {
      await classroomService.removeMember(id, memberId)
      setMembers((m) => m.filter((x) => x.id !== memberId))
      toast('Student removed until current session ends', 'success')
    } catch (err: any) {
      toast(err?.message || 'Failed to remove student', 'error')
    }
  }

  const handleSaveSettings = async () => {
    if (!classroom || !editName.trim()) {
      toast('Classroom name is required', 'error')
      return
    }
    setSavingSettings(true)
    try {
      const updated = await classroomService.updateClassroom(classroom.id, {
        name: editName.trim(),
        courseCode: editCourseCode.trim() || null,
      })
      setClassroom(updated)
      toast('Classroom settings saved', 'success')
    } catch (err: any) {
      toast(err?.message || 'Failed to save settings', 'error')
    } finally {
      setSavingSettings(false)
    }
  }

  if (loading) return <PageLoader />
  if (!classroom) {
    return (
      <EmptyState
        title={loadError ? 'Unable to load classroom' : 'Classroom not found'}
        description={loadError || 'This classroom may have been removed.'}
      />
    )
  }

  const liveSession = sessions.find((s) => s.status === 'live')
  const isPrivateClassroom = classroom.visibility !== 'public'

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Easy jump-back bar when a class is live */}
      {liveSession && (
        <div className="rounded-xl bg-gradient-to-r from-red-600 to-rose-600 p-3.5 text-white flex flex-wrap items-center justify-between gap-3 shadow-md">
          <div className="flex items-center gap-2.5">
            <Radio className="h-5 w-5 live-indicator shrink-0" />
            <div>
              <p className="text-sm font-semibold">{liveSession.title} is LIVE now</p>
              <p className="text-xs text-red-100">
                {isLecturer
                  ? 'You can manage students or sessions here and jump straight back into class.'
                  : 'Your lecturer has started the class.'}
              </p>
            </div>
          </div>
          <Link to={`/classrooms/${id}/live?session=${liveSession.id}`}>
            <Button size="sm" className="bg-white text-red-700 hover:bg-red-50">
              <Radio className="h-4 w-4" />
              {isLecturer ? 'Return to Live Class' : 'Join The Class'}
            </Button>
          </Link>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start gap-4">
        <Link to="/classrooms">
          <Button variant="ghost" size="icon" className="shrink-0">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold truncate">{classroom.name}</h1>
            <Badge variant={isPrivateClassroom ? 'default' : 'brand'} className="capitalize">
              {classroom.visibility === 'public' ? 'Public' : 'Private'}
            </Badge>
            {liveSession && <Badge variant="live" className="live-indicator">LIVE</Badge>}
          </div>
          <p className="text-slate-500 mt-1">
            {classroom.courseCode && `${classroom.courseCode} · `}
            {classroom.subject} · {classroom.lecturerName}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!isLecturer && (
            liveSession ? (
              <Link to={`/classrooms/${id}/live?session=${liveSession.id}`}>
                <Button variant="danger">
                  <Radio className="h-4 w-4" /> Join The Class
                </Button>
              </Link>
            ) : (
              <Badge variant="default" className="px-3 py-2 text-xs">
                Waiting for Lecturer to Start
              </Badge>
            )
          )}
          {isLecturer && (
            <>
              <Button
                variant={liveSession ? 'danger' : 'primary'}
                onClick={handleStartClassNow}
                loading={startingClass}
              >
                {liveSession ? (
                  <>
                    <Radio className="h-4 w-4" /> Open Live Class
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" /> Start The Class
                  </>
                )}
              </Button>
              <Button variant="outline" onClick={() => setInviteOpen(true)}>
                <Mail className="h-4 w-4" /> Invite
              </Button>
              <Button variant="outline" onClick={() => setScheduleOpen(true)}>
                <Plus className="h-4 w-4" /> Schedule
              </Button>
              {isPrivateClassroom && (
                <Button variant="outline" onClick={copyPrivateLink}>
                  <Copy className="h-4 w-4" /> Copy Link
                </Button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200 dark:border-slate-800 overflow-x-auto">
        <nav className="flex gap-1 min-w-max">
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={cn(
                'px-4 py-2.5 text-sm font-medium capitalize border-b-2 transition-colors',
                tab === t
                  ? 'border-brand-600 text-brand-600'
                  : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              )}
            >
              {t === 'sessions' ? 'Practical Sessions' : t}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab content */}
      {tab === 'overview' && (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>About</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-slate-600 dark:text-slate-300">{classroom.description || 'No description provided yet.'}</p>
                <div className="grid grid-cols-2 gap-4 mt-4 text-sm">
                  <div>
                    <p className="text-slate-500">Institution</p>
                    <p className="font-medium">{classroom.institution || '—'}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Visibility</p>
                    <p className="font-medium capitalize">
                      {classroom.visibility === 'public' ? 'Public' : 'Private'}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-500">Students</p>
                    <p className="font-medium">{classroom.studentCount}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Created</p>
                    <p className="font-medium">{formatDate(classroom.createdAt)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Upcoming Sessions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {sessions.filter((s) => s.status === 'scheduled' || s.status === 'live').length === 0 && (
                  <p className="text-sm text-slate-500">No upcoming sessions.</p>
                )}
                {sessions
                  .filter((s) => s.status === 'scheduled' || s.status === 'live')
                  .map((s) => (
                    <div key={s.id} className="flex items-center justify-between gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                      <div>
                        <p className="font-medium">{s.title}</p>
                        <p className="text-xs text-slate-500">
                          {formatDate(s.scheduledAt)} · {formatTime(s.scheduledAt)}
                        </p>
                      </div>
                      {s.status === 'live' ? (
                        <Link to={`/classrooms/${id}/live?session=${s.id}`}>
                          <Button size="sm" variant="danger">
                            <Radio className="h-3.5 w-3.5" /> {isLecturer ? 'Open Live' : 'Join The Class'}
                          </Button>
                        </Link>
                      ) : isLecturer ? (
                        <Button size="sm" onClick={() => handleStart(s.id)}>
                          <Play className="h-3.5 w-3.5" /> Start The Class
                        </Button>
                      ) : (
                        <Badge>Scheduled</Badge>
                      )}
                    </div>
                  ))}
              </CardContent>
            </Card>
          </div>
          <div>
            <Card>
              <CardHeader>
                <CardTitle>Lecturer</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-full bg-brand-100 dark:bg-brand-900 flex items-center justify-center text-lg font-bold text-brand-700">
                    {classroom.lecturerName.charAt(0)}
                  </div>
                  <div>
                    <p className="font-medium">{classroom.lecturerName}</p>
                    <p className="text-sm text-slate-500">Owner</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {tab === 'students' && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Students ({members.length})</CardTitle>
              <p className="text-xs text-slate-500 mt-1">
                Displays each joined user&apos;s LENORY AI name and classroom tag.
              </p>
            </div>
            {isLecturer && (
              <Button size="sm" onClick={() => setInviteOpen(true)}>
                <Mail className="h-4 w-4" /> Invite
              </Button>
            )}
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 text-left text-slate-500">
                    <th className="px-5 py-3 font-medium">LENORY Name</th>
                    <th className="px-5 py-3 font-medium">Tag</th>
                    <th className="px-5 py-3 font-medium hidden sm:table-cell">LENORY ID</th>
                    <th className="px-5 py-3 font-medium">Joined</th>
                    {isLecturer && <th className="px-5 py-3 font-medium">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {members.map((m) => (
                    <tr key={m.id}>
                      <td className="px-5 py-3 font-medium">{m.fullName}</td>
                      <td className="px-5 py-3">
                        <Badge variant={m.role === 'owner' ? 'brand' : m.role === 'co-lecturer' ? 'warning' : 'success'} className="capitalize">
                          {m.role}
                        </Badge>
                      </td>
                      <td className="px-5 py-3 text-slate-500 hidden sm:table-cell">{m.lenoryId}</td>
                      <td className="px-5 py-3 text-slate-500">{formatDate(m.joinedAt)}</td>
                      {isLecturer && (
                        <td className="px-5 py-3">
                          {m.role !== 'owner' && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleRemove(m.id)}
                              title="Remove student until session ends"
                            >
                              <Trash2 className="h-4 w-4 text-red-500" />
                            </Button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {isLecturer && (
              <p className="px-5 py-3 text-xs text-slate-500 border-t border-slate-100 dark:border-slate-800">
                Removing a student prevents them from joining the active session and excludes them from attendance until the session ends.
              </p>
            )}
            {isLecturer && invitations.filter((i) => i.status === 'pending').length > 0 && (
              <div className="px-5 py-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <p className="text-sm font-medium">Pending invitations</p>
                {invitations
                  .filter((i) => i.status === 'pending')
                  .map((i) => (
                    <div key={i.id} className="flex items-center justify-between text-sm py-1 gap-2">
                      <span className="text-slate-600 dark:text-slate-400 truncate">
                        {i.invitedEmail || i.invitedLenoryId}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <Badge variant="warning">Pending</Badge>
                        {isPrivateClassroom && (
                          <Button size="sm" variant="ghost" onClick={copyPrivateLink}>
                            <Copy className="h-3.5 w-3.5" /> Link
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {tab === 'sessions' && (
        <div className="space-y-4">
          {isLecturer && (
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setScheduleOpen(true)}>
                <Plus className="h-4 w-4" /> Schedule Practical
              </Button>
              <Button onClick={handleStartClassNow} loading={startingClass}>
                <Play className="h-4 w-4" /> Start The Class
              </Button>
            </div>
          )}
          <div className="grid gap-3">
            {sessions.length === 0 && (
              <Card>
                <CardContent className="py-6 text-center text-sm text-slate-500">
                  No practical sessions yet.
                </CardContent>
              </Card>
            )}
            {sessions.map((s) => (
              <Card key={s.id}>
                <CardContent className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold">{s.title}</p>
                      <Badge
                        variant={
                          s.status === 'live'
                            ? 'live'
                            : s.status === 'ended'
                            ? 'default'
                            : 'brand'
                        }
                      >
                        {s.status}
                      </Badge>
                    </div>
                    <p className="text-sm text-slate-500 mt-1">
                      <Clock className="h-3.5 w-3.5 inline mr-1" />
                      {formatDate(s.scheduledAt)} · {formatTime(s.scheduledAt)}
                      {s.studentCount > 0 && ` · ${s.studentCount} students`}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {s.status === 'live' && (
                      <Link to={`/classrooms/${id}/live?session=${s.id}`}>
                        <Button size="sm" variant="danger">
                          <Radio className="h-3.5 w-3.5" /> {isLecturer ? 'Open Live Class' : 'Join The Class'}
                        </Button>
                      </Link>
                    )}
                    {s.status === 'scheduled' && isLecturer && (
                      <Button size="sm" onClick={() => handleStart(s.id)}>
                        <Play className="h-3.5 w-3.5" /> Start The Class
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {tab === 'files' && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Shared Files</CardTitle>
              <p className="text-xs text-slate-500 mt-1">
                Course handouts, starter code, PDFs, and study resources shared with classroom members.
              </p>
            </div>
            {isLecturer && (
              <Button size="sm" variant="outline" onClick={() => toast('Upload files via live code sync or backend storage', 'info')}>
                <Plus className="h-4 w-4" /> Upload
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-2">
            {files.length === 0 && <p className="text-sm text-slate-500">No files shared yet.</p>}
            {files.map((f) => (
              <div
                key={f.id}
                className="flex items-center justify-between gap-3 p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/50"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <FileText className="h-5 w-5 text-slate-400 shrink-0" />
                  <div className="min-w-0">
                    <p className="font-medium truncate">{f.name}</p>
                    <p className="text-xs text-slate-500">
                      {(f.size / 1024 / 1024).toFixed(1)} MB · {f.uploadedBy} · {formatRelative(f.uploadedAt)}
                    </p>
                  </div>
                </div>
                {f.url ? (
                  <a href={f.url} target="_blank" rel="noopener noreferrer">
                    <Button variant="ghost" size="icon">
                      <Download className="h-4 w-4" />
                    </Button>
                  </a>
                ) : (
                  <Button variant="ghost" size="icon" onClick={() => toast('No download URL attached to this file', 'info')}>
                    <Download className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {tab === 'attendance' && (
        <Card>
          <CardHeader>
            <CardTitle>Attendance Records</CardTitle>
          </CardHeader>
          <CardContent>
            {attendance.length === 0 ? (
              <p className="text-sm text-slate-500">Attendance records appear when students join a session and after sessions end.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-slate-500">
                      <th className="pb-2 font-medium">Student</th>
                      <th className="pb-2 font-medium">Joined</th>
                      <th className="pb-2 font-medium">Duration</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {attendance.map((a) => (
                      <tr key={a.id}>
                        <td className="py-3 font-medium">{a.userName}</td>
                        <td className="py-3 text-slate-500">{formatTime(a.joinedAt)}</td>
                        <td className="py-3 text-slate-500">
                          {a.durationMinutes != null ? `${a.durationMinutes} min` : 'Active'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {tab === 'settings' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Classroom Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                label="Classroom name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                disabled={!isLecturer}
              />
              <Input
                label="Course code"
                value={editCourseCode}
                onChange={(e) => setEditCourseCode(e.target.value)}
                disabled={!isLecturer}
              />
              {isLecturer && (
                <Button onClick={handleSaveSettings} loading={savingSettings}>
                  Save changes
                </Button>
              )}
            </CardContent>
          </Card>

          {isPrivateClassroom ? (
            <Card>
              <CardHeader>
                <CardTitle>Private Join Link</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex gap-2">
                  <Input
                    readOnly
                    value={joinUrl}
                    className="font-mono text-xs"
                  />
                  <Button variant="outline" onClick={copyPrivateLink}>
                    <LinkIcon className="h-4 w-4" />
                  </Button>
                </div>
                <p className="text-xs text-slate-500 mt-2">
                  Only students who receive this link or an email invite can access this private classroom and see its scheduled classes.
                </p>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Public Discovery</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-slate-500">
                  This classroom is Public. Any signed-in LENORY user can find and join it from their Invitations page.
                </p>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-brand-600" />
                LENORY Plan &amp; Paystack Billing
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-500">Your current LENORY tier</span>
                <Badge variant="brand" className="uppercase">
                  {user?.subscriptionTier || 'free'}
                </Badge>
              </div>
              <p className="text-sm text-slate-500">
                Classroom AI &amp; student entitlements share your existing LENORY AI Paystack subscription and credit wallet.
              </p>
              <a
                href="https://lenory-backend.onrender.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:underline"
              >
                Manage subscription on LENORY AI <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Invite modal — Email only with live Supabase Auth verification */}
      <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} title="Invite Student by Email">
        <div className="space-y-4">
          <Input
            label="Student email address"
            type="email"
            placeholder="student@university.edu"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
          />

          {/* Live verification card below input */}
          {emailCheckState === 'checking' && (
            <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-xs text-slate-600 dark:text-slate-300">
              <Loader2 className="h-4 w-4 animate-spin text-brand-600" />
              <span>Verifying email with LENORY Supabase Auth...</span>
            </div>
          )}

          {emailCheckState === 'verified' && (
            <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-xs font-medium text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Verified LENORY User — this email can log in and see the invitation.</span>
            </div>
          )}

          {emailCheckState === 'not-found' && (
            <div className="flex items-center gap-2 px-3 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300">
              <span>Not a Lenory User — they will need to sign up on LENORY AI first.</span>
            </div>
          )}

          <Button className="w-full" onClick={handleInvite} loading={inviting}>
            Send Invitation
          </Button>
        </div>
      </Modal>

      {/* Schedule modal */}
      <Modal open={scheduleOpen} onClose={() => setScheduleOpen(false)} title="Schedule Practical Session">
        <div className="space-y-4">
          <Input
            label="Session title"
            placeholder="e.g. Exception Handling & File I/O"
            value={sessionTitle}
            onChange={(e) => setSessionTitle(e.target.value)}
          />
          <Input
            label="Date & time"
            type="datetime-local"
            value={sessionDate}
            onChange={(e) => setSessionDate(e.target.value)}
          />
          <Button className="w-full" onClick={handleSchedule}>
            Schedule Session
          </Button>
        </div>
      </Modal>
    </div>
  )
}
