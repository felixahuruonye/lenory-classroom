import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BookOpen,
  Users,
  Calendar,
  Plus,
  ArrowRight,
  Radio,
  FileText,
  UserPlus,
  AlertCircle,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useBackendStatus } from '../contexts/BackendStatusContext'
import { classroomService } from '../services/classroom'
import type { Classroom, PracticalSession, ActivityItem } from '../types'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { PageLoader } from '../components/ui/Spinner'
import { formatDate, formatTime, formatRelative } from '../lib/utils'

export function DashboardPage() {
  const { user, isLecturer } = useAuth()
  const { readyVersion } = useBackendStatus()
  const [classrooms, setClassrooms] = useState<Classroom[]>([])
  const [sessions, setSessions] = useState<PracticalSession[]>([])
  const [activities, setActivities] = useState<ActivityItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    async function load() {
      if (!user) return
      setLoading(true)
      setError(null)
      try {
        const [cls, ses, act] = await Promise.all([
          classroomService.getMyClassrooms(user.id),
          classroomService.getSessions(),
          classroomService.getActivities(),
        ])
        if (!mounted) return
        setClassrooms(cls)
        setSessions(ses)
        setActivities(act)
      } catch (err: any) {
        if (!mounted) return
        setClassrooms([])
        setSessions([])
        setActivities([])
        setError(err?.message || 'Unable to load classroom data from backend.')
      } finally {
        if (mounted) setLoading(false)
      }
    }
    load()
    return () => {
      mounted = false
    }
  }, [user, readyVersion])

  if (loading) return <PageLoader />

  const liveSession = sessions.find((s) => s.status === 'live')
  const upcoming = sessions.filter((s) => s.status === 'scheduled').slice(0, 4)
  const totalStudents = classrooms.reduce((sum, c) => sum + c.studentCount, 0)
  const ownsAnyClassroom = classrooms.some((c) => c.lecturerId === user?.id)
  const showStudentCount = isLecturer || ownsAnyClassroom

  return (
    <div className="space-y-6 animate-fade-in">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 p-4 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-sm text-amber-800 dark:text-amber-200"
        >
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-medium">Backend data unavailable</p>
            <p className="text-xs mt-0.5 opacity-90">{error}</p>
          </div>
        </div>
      )}

      {/* Welcome */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Welcome back, {user?.fullName?.split(' ')[0]}
          </h1>
          <p className="text-slate-500 mt-1">
            Manage your classrooms or join practical sessions
          </p>
        </div>
        <Link to="/classrooms/create">
          <Button>
            <Plus className="h-4 w-4" />
            Create Classroom
          </Button>
        </Link>
      </div>

      {/* Live banner */}
      {liveSession && (
        <Link
          to={`/classrooms/${liveSession.classroomId}/live?session=${liveSession.id}`}
          className="block"
        >
          <div className="rounded-xl bg-gradient-to-r from-red-600 to-rose-600 p-4 sm:p-5 text-white shadow-lg hover:shadow-xl transition-shadow">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-white/20 flex items-center justify-center">
                  <Radio className="h-5 w-5 live-indicator" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="live" className="live-indicator">LIVE</Badge>
                    <span className="font-semibold">{liveSession.title}</span>
                  </div>
                  <p className="text-sm text-red-100 mt-0.5">
                    {liveSession.classroomName} · {liveSession.studentCount} students
                  </p>
                </div>
              </div>
              <Button variant="secondary" size="sm" className="shrink-0 bg-white text-red-700 hover:bg-red-50">
                Join now <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </Link>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-brand-100 dark:bg-brand-900/40 flex items-center justify-center">
                <BookOpen className="h-5 w-5 text-brand-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{classrooms.length}</p>
                <p className="text-xs text-slate-500">Classrooms</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center">
                <Users className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{showStudentCount ? totalStudents : classrooms.length}</p>
                <p className="text-xs text-slate-500">{showStudentCount ? 'Students' : 'Joined'}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center">
                <Calendar className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{upcoming.length}</p>
                <p className="text-xs text-slate-500">Upcoming</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-violet-100 dark:bg-violet-900/40 flex items-center justify-center">
                <FileText className="h-5 w-5 text-violet-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{sessions.filter((s) => s.status === 'ended').length}</p>
                <p className="text-xs text-slate-500">Past sessions</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Classrooms */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Your Classrooms</h2>
            <Link to="/classrooms" className="text-sm text-brand-600 hover:underline">
              View all
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            {classrooms.length === 0 && (
              <Card className="sm:col-span-2">
                <CardContent className="py-6 text-center text-sm text-slate-500">
                  No classrooms yet.
                </CardContent>
              </Card>
            )}
            {classrooms.slice(0, 4).map((c) => (
              <Link key={c.id} to={`/classrooms/${c.id}`}>
                <Card className="h-full hover:border-brand-300 dark:hover:border-brand-700 transition-colors cursor-pointer">
                  <CardContent className="pt-5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white line-clamp-1">{c.name}</p>
                        <p className="text-sm text-slate-500 mt-0.5">
                          {c.courseCode ? `${c.courseCode} · ` : ''}{c.subject}
                        </p>
                      </div>
                      <Badge variant="brand">{c.studentCount}</Badge>
                    </div>
                    {c.nextSessionAt && (
                      <p className="text-xs text-slate-400 mt-3">
                        Next: {formatDate(c.nextSessionAt)} {formatTime(c.nextSessionAt)}
                      </p>
                    )}
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>

          {/* Upcoming sessions */}
          <div className="mt-6">
            <h2 className="text-lg font-semibold mb-4">Upcoming Practicals</h2>
            <Card>
              <CardContent className="p-0 divide-y divide-slate-100 dark:divide-slate-800">
                {upcoming.length === 0 && (
                  <p className="p-5 text-sm text-slate-500">No upcoming sessions scheduled.</p>
                )}
                {upcoming.map((s) => (
                  <div key={s.id} className="flex items-center justify-between gap-4 px-5 py-4">
                    <div>
                      <p className="font-medium">{s.title}</p>
                      <p className="text-sm text-slate-500">{s.classroomName}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-medium">{formatDate(s.scheduledAt)}</p>
                      <p className="text-xs text-slate-500">{formatTime(s.scheduledAt)}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Activity + quick actions */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Link to="/classrooms/create">
                <Button variant="outline" className="w-full justify-start">
                  <Plus className="h-4 w-4" /> Create classroom
                </Button>
              </Link>
              <Link to="/invitations">
                <Button variant="outline" className="w-full justify-start">
                  <UserPlus className="h-4 w-4" /> View invitations
                </Button>
              </Link>
              {liveSession && (
                <Link to={`/classrooms/${liveSession.classroomId}/live?session=${liveSession.id}`}>
                  <Button className="w-full justify-start" variant="danger">
                    <Radio className="h-4 w-4" /> Go to live session
                  </Button>
                </Link>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {activities.length === 0 && (
                <p className="text-sm text-slate-500">No recent activity.</p>
              )}
              {activities.slice(0, 6).map((a) => (
                <div key={a.id} className="flex gap-3">
                  <div className="h-2 w-2 mt-2 rounded-full bg-brand-500 shrink-0" />
                  <div>
                    <p className="text-sm text-slate-700 dark:text-slate-300">{a.message}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{formatRelative(a.timestamp)}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
