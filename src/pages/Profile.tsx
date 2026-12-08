import React from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useTheme } from '../contexts/ThemeContext'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Moon, Sun, Code2, Monitor } from 'lucide-react'
import { Link } from 'react-router-dom'

export function ProfilePage() {
  const { user, switchDemoRole, isLecturer } = useAuth()
  const { theme, toggleTheme } = useTheme()

  return (
    <div className="max-w-2xl space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">Profile & Settings</h1>
        <p className="text-slate-500 mt-1">Your LENORY identity and preferences</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-full bg-brand-100 dark:bg-brand-900 flex items-center justify-center text-2xl font-bold text-brand-700 dark:text-brand-300">
              {user?.fullName?.charAt(0)}
            </div>
            <div>
              <p className="text-lg font-semibold">{user?.fullName}</p>
              <p className="text-sm text-slate-500">{user?.email}</p>
              <div className="flex items-center gap-2 mt-1">
                <Badge variant="brand">{user?.lenoryId}</Badge>
                <Badge>{user?.role}</Badge>
              </div>
            </div>
          </div>
          {user?.institution && (
            <p className="text-sm text-slate-500 mt-4">Institution: {user.institution}</p>
          )}
          <p className="text-xs text-slate-400 mt-3">
            Profile data will sync from the shared LENORY Supabase user record.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-between">
          <div>
            <p className="font-medium">Theme</p>
            <p className="text-sm text-slate-500">Light or dark mode</p>
          </div>
          <Button variant="outline" onClick={toggleTheme}>
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            {theme === 'dark' ? 'Light' : 'Dark'}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Demo Role Switcher</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-slate-500">
            Switch between lecturer and student experiences for testing. In production this is determined by classroom membership.
          </p>
          <div className="flex gap-2">
            <Button
              variant={isLecturer ? 'primary' : 'outline'}
              onClick={() => switchDemoRole('lecturer')}
            >
              Lecturer
            </Button>
            <Button
              variant={!isLecturer ? 'primary' : 'outline'}
              onClick={() => switchDemoRole('student', 0)}
            >
              Student (Chioma)
            </Button>
            <Button variant="outline" onClick={() => switchDemoRole('student', 1)}>
              Student (Ibrahim)
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Future Features</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
            <Code2 className="h-5 w-5 text-slate-400 mt-0.5" />
            <div>
              <p className="font-medium text-sm">Mobile Java IDE</p>
              <p className="text-xs text-slate-500">
                In-browser / mobile code editor with compile & run via isolated execution service. Placeholder only — not implemented.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
            <Monitor className="h-5 w-5 text-slate-400 mt-0.5" />
            <div>
              <p className="font-medium text-sm">LENORY Classroom Bridge</p>
              <p className="text-xs text-slate-500">
                Windows companion app for VS Code, IntelliJ, Eclipse. Connection panel is ready in the live classroom.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
