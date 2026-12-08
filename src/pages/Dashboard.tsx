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
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { classroomService } from '../services/classroom'
import type { Classroom, PracticalSession, ActivityItem } from '../types'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { PageLoader } from '../components/ui/Spinner'
import { formatDate, formatTime, formatRelative } from '../lib/utils'

export function DashboardPage() {
  const { user, isLecturer } = useAuth()
  const [classrooms, setClassrooms] = useState<Classroom[]>([])
  const [sessions, setSessions] = useState<PracticalSession[]>([])
  const [activities, setActivities] = useState<ActivityItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      if (!user) return
      const [cls, ses, act] = await Promise.all([
        classroomService.getMyClassrooms(user.id),
        classroomService.getSessions(),
        classroomService.getActivities(),
      ])
      setClassrooms(cls)
      setSessions(ses)
      setActivities(act)
      setLoading(false)
    }
    load()
  }, [user])

  if (loading) return <PageLoader />

  const liveSession = sessions.find((s) => s.status === 'live')
  const upcoming = sessions.filter((s) => s.status === 'scheduled').slice(0, 4)
  const totalStudents = classrooms.reduce((sum, c) => sum + c.studentCount, 0)

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Welcome */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Welcome back, {user?.fullName?.split(' ')[0]}
          </h1>
          <p className="text-slate-500 mt-1">
            {isLecturer
              ? 'Manage your classrooms and practical sessions'
              : 'Join your practical sessions and follow along'}
          </p>
        </div>
        {isLecturer && (
          <Link to="/classrooms/create">
            <Button>
              <Plus className="h-4 w-4" />
              Create Classroom
            </Button>
          </Link>
        )}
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
                <p className="text-2xl font-bold">{isLecturer ? totalStudents : classrooms.length}</p>
                <p className="text-xs text-slate-500">{isLecturer ? 'Students' : 'Joined'}</p>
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
          {isLecturer && (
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
                <Link to="/classrooms">
                  <Button variant="outline" className="w-full justify-start">
                    <UserPlus className="h-4 w-4" /> Invite students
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
          )}

          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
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
