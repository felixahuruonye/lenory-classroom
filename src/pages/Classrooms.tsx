import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, BookOpen, Users, Calendar } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { classroomService } from '../services/classroom'
import type { Classroom } from '../types'
import { Card, CardContent } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { PageLoader } from '../components/ui/Spinner'
import { EmptyState } from '../components/ui/EmptyState'
import { formatDate, formatTime } from '../lib/utils'

export function ClassroomsPage() {
  const { user, isLecturer } = useAuth()
  const [classrooms, setClassrooms] = useState<Classroom[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    classroomService.getMyClassrooms(user.id).then((c) => {
      setClassrooms(c)
      setLoading(false)
    })
  }, [user])

  if (loading) return <PageLoader />

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Classrooms</h1>
          <p className="text-slate-500 mt-1">
            {isLecturer ? 'Manage your teaching spaces' : 'Your enrolled classrooms'}
          </p>
        </div>
        {isLecturer && (
          <Link to="/classrooms/create">
            <Button>
              <Plus className="h-4 w-4" /> Create
            </Button>
          </Link>
        )}
      </div>

      {classrooms.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-12 w-12" />}
          title="No classrooms yet"
          description={
            isLecturer
              ? 'Create your first classroom to start teaching practical sessions.'
              : 'Accept an invitation to join a classroom.'
          }
          action={
            isLecturer ? (
              <Link to="/classrooms/create">
                <Button>Create Classroom</Button>
              </Link>
            ) : (
              <Link to="/invitations">
                <Button>View Invitations</Button>
              </Link>
            )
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
