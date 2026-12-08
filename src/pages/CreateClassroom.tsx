import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { classroomService } from '../services/classroom'
import { Button } from '../components/ui/Button'
import { Input, Textarea, Select } from '../components/ui/Input'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card'
import { useToast } from '../components/ui/Toast'
import { Link } from 'react-router-dom'

export function CreateClassroomPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { toast } = useToast()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    name: '',
    subject: 'Programming',
    courseCode: '',
    description: '',
    institution: user?.institution || '',
    visibility: 'invite-only' as const,
  })

  const update = (key: string, value: string) => setForm((f) => ({ ...f, [key]: value }))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim()) {
      toast('Classroom name is required', 'error')
      return
    }
    if (!user) return
    setLoading(true)
    try {
      const classroom = await classroomService.createClassroom({
        ...form,
        lecturerId: user.id,
        lecturerName: user.fullName,
      })
      toast('Classroom created successfully', 'success')
      navigate(`/classrooms/${classroom.id}`)
    } catch {
      toast('Failed to create classroom', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center gap-3">
        <Link to="/classrooms">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold">Create Classroom</h1>
          <p className="text-slate-500 text-sm">Set up a new practical teaching space</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Classroom details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <Input
              label="Classroom name"
              placeholder="e.g. Java Programming Practical"
              value={form.name}
              onChange={(e) => update('name', e.target.value)}
              required
            />
            <div className="grid sm:grid-cols-2 gap-4">
              <Select
                label="Subject"
                value={form.subject}
                onChange={(e) => update('subject', e.target.value)}
                options={[
                  { value: 'Programming', label: 'Programming' },
                  { value: 'Web Development', label: 'Web Development' },
                  { value: 'Databases', label: 'Databases' },
                  { value: 'Data Structures', label: 'Data Structures' },
                  { value: 'Mobile Development', label: 'Mobile Development' },
                  { value: 'Other', label: 'Other' },
                ]}
              />
              <Input
                label="Course code (optional)"
                placeholder="e.g. COS 104"
                value={form.courseCode}
                onChange={(e) => update('courseCode', e.target.value)}
              />
            </div>
            <Textarea
              label="Description"
              placeholder="What will students learn in this classroom?"
              value={form.description}
              onChange={(e) => update('description', e.target.value)}
            />
            <Input
              label="Institution (optional)"
              placeholder="e.g. University of Lagos"
              value={form.institution}
              onChange={(e) => update('institution', e.target.value)}
            />
            <Select
              label="Visibility"
              value={form.visibility}
              onChange={(e) => update('visibility', e.target.value)}
              options={[
                { value: 'invite-only', label: 'Invite only — students need an invitation' },
                { value: 'private', label: 'Private — only you and accepted members' },
                { value: 'public', label: 'Public — discoverable (future)' },
              ]}
            />
            <div className="flex gap-3 pt-2">
              <Button type="submit" loading={loading}>
                Create Classroom
              </Button>
              <Link to="/classrooms">
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
