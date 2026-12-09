import React, { useEffect, useState } from 'react'
import { useParams, Link, useSearchParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  Users,
  Calendar,
  FileText,
  Settings,
  Radio,
  Plus,
  Mail,
  Trash2,
  Play,
  Clock,
  Download,
  Link as LinkIcon,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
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
  const [inviteLenoryId, setInviteLenoryId] = useState('')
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
        const ended = s.find((x) => x.status === 'ended')
        if (ended) {
          const att = await classroomService.getAttendance(ended.id).catch(() => [])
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
  }, [id])

  const isLecturer =
    memberRole === 'owner' ||
    memberRole === 'co-lecturer' ||
    (Boolean(user?.id) && classroom?.lecturerId === user?.id)

  const setTab = (t: Tab) => setSearchParams({ tab: t })

  const handleInvite = async () => {
    if (!classroom || (!inviteEmail && !inviteLenoryId)) {
      toast('Enter email or LENORY ID', 'error')
      return
    }
    try {
      await classroomService.createInvitation({
        classroomId: classroom.id,
        email: inviteEmail || undefined,
        lenoryId: inviteLenoryId || undefined,
      })
      const inv = await classroomService.getInvitations(undefined, classroom.id)
      setInvitations(inv)
      toast('Invitation sent', 'success')
      setInviteOpen(false)
      setInviteEmail('')
      setInviteLenoryId('')
    } catch (err: any) {
      toast(err?.message || 'Failed to send invitation', 'error')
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
      toast('Session started', 'success')
      navigate(`/classrooms/${id}/live?session=${sessionId}`)
    } catch (err: any) {
      toast(err?.message || 'Failed to start session', 'error')
    }
  }

  const handleRemove = async (memberId: string) => {
    if (!id) return
    try {
      await classroomService.removeMember(id, memberId)
      setMembers((m) => m.filter((x) => x.id !== memberId))
      toast('Student removed', 'success')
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

  return (
    <div className="space-y-6 animate-fade-in">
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
            {liveSession && <Badge variant="live" className="live-indicator">LIVE</Badge>}
          </div>
          <p className="text-slate-500 mt-1">
            {classroom.courseCode && `${classroom.courseCode} · `}
            {classroom.subject} · {classroom.lecturerName}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {liveSession && (
            <Link to={`/classrooms/${id}/live?session=${liveSession.id}`}>
              <Button variant="danger">
                <Radio className="h-4 w-4" /> Join Live
              </Button>
            </Link>
          )}
          {isLecturer && (
            <>
              <Button variant="outline" onClick={() => setInviteOpen(true)}>
                <Mail className="h-4 w-4" /> Invite
              </Button>
              <Button onClick={() => setScheduleOpen(true)}>
                <Plus className="h-4 w-4" /> Schedule
              </Button>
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
                <p className="text-slate-600 dark:text-slate-300">{classroom.description}</p>
                <div className="grid grid-cols-2 gap-4 mt-4 text-sm">
                  <div>
                    <p className="text-slate-500">Institution</p>
                    <p className="font-medium">{classroom.institution || '—'}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Visibility</p>
                    <p className="font-medium capitalize">{classroom.visibility}</p>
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
                          <Badge variant="live">LIVE</Badge>
                        </Link>
                      ) : isLecturer ? (
                        <Button size="sm" onClick={() => handleStart(s.id)}>
                          <Play className="h-3.5 w-3.5" /> Start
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
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Students ({members.length})</CardTitle>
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
                    <th className="px-5 py-3 font-medium">Name</th>
                    <th className="px-5 py-3 font-medium hidden sm:table-cell">LENORY ID</th>
                    <th className="px-5 py-3 font-medium hidden md:table-cell">Email</th>
                    <th className="px-5 py-3 font-medium">Joined</th>
                    {isLecturer && <th className="px-5 py-3 font-medium">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {members.map((m) => (
                    <tr key={m.id}>
                      <td className="px-5 py-3 font-medium">{m.fullName}</td>
                      <td className="px-5 py-3 text-slate-500 hidden sm:table-cell">{m.lenoryId}</td>
                      <td className="px-5 py-3 text-slate-500 hidden md:table-cell">{m.email}</td>
                      <td className="px-5 py-3 text-slate-500">{formatDate(m.joinedAt)}</td>
                      {isLecturer && (
                        <td className="px-5 py-3">
                          <Button variant="ghost" size="icon" onClick={() => handleRemove(m.id)}>
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {isLecturer && invitations.filter((i) => i.status === 'pending').length > 0 && (
              <div className="px-5 py-4 border-t border-slate-100 dark:border-slate-800">
                <p className="text-sm font-medium mb-2">Pending invitations</p>
                {invitations
                  .filter((i) => i.status === 'pending')
                  .map((i) => (
                    <div key={i.id} className="flex items-center justify-between text-sm py-1">
                      <span className="text-slate-600 dark:text-slate-400">
                        {i.invitedEmail || i.invitedLenoryId}
                      </span>
                      <Badge variant="warning">Pending</Badge>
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
            <div className="flex justify-end">
              <Button onClick={() => setScheduleOpen(true)}>
                <Plus className="h-4 w-4" /> Schedule Practical
              </Button>
            </div>
          )}
          <div className="grid gap-3">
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
                          <Radio className="h-3.5 w-3.5" /> Join
                        </Button>
                      </Link>
                    )}
                    {s.status === 'scheduled' && isLecturer && (
                      <Button size="sm" onClick={() => handleStart(s.id)}>
                        <Play className="h-3.5 w-3.5" /> Start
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
            <CardTitle>Shared Files</CardTitle>
            {isLecturer && (
              <Button size="sm" variant="outline" onClick={() => toast('File upload will connect to backend storage', 'info')}>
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
                <Button variant="ghost" size="icon" onClick={() => toast('Download will be available with backend', 'info')}>
                  <Download className="h-4 w-4" />
                </Button>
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
              <p className="text-sm text-slate-500">Attendance records appear after sessions end.</p>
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
                        <td className="py-3 text-slate-500">{a.durationMinutes} min</td>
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
          <Card>
            <CardHeader>
              <CardTitle>Invitation Link</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                <Input
                  readOnly
                  value={`${window.location.origin}/invitations`}
                  className="font-mono text-xs"
                />
                <Button
                  variant="outline"
                  onClick={() => {
                    navigator.clipboard?.writeText(`${window.location.origin}/invitations`)
                    toast('Link copied', 'success')
                  }}
                >
                  <LinkIcon className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-xs text-slate-500 mt-2">Students can accept invitations from their Invitations page</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Pricing & Entitlements</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-slate-500 mb-3">
                Classroom subscriptions will use the existing LENORY Paystack infrastructure. Pricing is configurable by platform admins.
              </p>
              <Badge variant="brand">Placeholder — not activated</Badge>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Invite modal */}
      <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} title="Invite Students">
        <div className="space-y-4">
          <Input
            label="Email address"
            placeholder="student@university.edu.ng"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
          />
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-200 dark:border-slate-700" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="px-2 bg-white dark:bg-slate-900 text-slate-500">or</span>
            </div>
          </div>
          <Input
            label="LENORY ID"
            placeholder="LEN-90122"
            value={inviteLenoryId}
            onChange={(e) => setInviteLenoryId(e.target.value)}
          />
          <Button className="w-full" onClick={handleInvite}>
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
