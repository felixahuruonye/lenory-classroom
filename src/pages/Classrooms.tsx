import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, BookOpen, Users, Calendar, AlertCircle } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { useBackendStatus } from '../contexts/BackendStatusContext'
import { classroomService } from '../services/classroom'
import type { Classroom } from '../types'
import { Card, CardContent } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { PageLoader } from '../components/ui/Spinner'
import { EmptyState } from '../components/ui/EmptyState'
import { formatDate } from '../lib/utils'

export function ClassroomsPage() {
  const { user } = useAuth()
  const { readyVersion } = useBackendStatus()
  const [classrooms, setClassrooms] = useState<Classroom[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!user) return
    let mounted = true
    setLoading(true)
    setError(null)
    classroomService
      .getMyClassrooms(user.id)
      .then((c) => {
        if (mounted) setClassrooms(c)
      })
      .catch((err: any) => {
        if (mounted) {
          setClassrooms([])
          setError(err?.message || 'Unable to load classrooms.')
        }
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [user, readyVersion])

  if (loading) return <PageLoader />

  return (
    <div className="space-y-6 animate-fade-in">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 p-4 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-sm text-amber-800 dark:text-amber-200"
        >
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <div>
            <p className="font-medium">Unable to fetch classrooms</p>
            <p className="text-xs mt-0.5 opacity-90">{error}</p>
          </div>
        </div>
      )}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Classrooms</h1>
          <p className="text-slate-500 mt-1">
            Your teaching and enrolled classrooms
          </p>
        </div>
        <Link to="/classrooms/create">
          <Button>
            <Plus className="h-4 w-4" /> Create
          </Button>
        </Link>
      </div>

      {classrooms.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-12 w-12" />}
          title="No classrooms yet"
          description="Create a classroom to start teaching, or accept an invitation to join one."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link to="/classrooms/create">
                <Button>Create Classroom</Button>
              </Link>
              <Link to="/invitations">
                <Button variant="outline">View Invitations</Button>
              </Link>
            </div>
          }
        />
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {classrooms.map((c) => (
            <Link key={c.id} to={`/classrooms/${c.id}`}>
              <Card className="h-full hover:border-brand-400 dark:hover:border-brand-600 transition-all hover:shadow-md cursor-pointer group">
                <CardContent className="pt-5 space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-brand-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm">
                      {(c.courseCode || c.name).slice(0, 3).toUpperCase()}
                    </div>
                    <Badge variant={c.status === 'active' ? 'success' : 'default'}>{c.status}</Badge>
                  </div>
                  <div>
                    <h3 className="font-semibold group-hover:text-brand-600 transition-colors line-clamp-1">
                      {c.name}
                    </h3>
                    <p className="text-sm text-slate-500 mt-0.5">
                      {c.courseCode && <span className="font-medium">{c.courseCode} · </span>}
                      {c.subject}
                    </p>
                  </div>
                  <p className="text-sm text-slate-500 line-clamp-2">{c.description}</p>
                  <div className="flex items-center gap-4 text-xs text-slate-400 pt-1">
                    <span className="flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" /> {c.studentCount}
                    </span>
                    {c.nextSessionAt && (
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatDate(c.nextSessionAt)}
                      </span>
                    )}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
