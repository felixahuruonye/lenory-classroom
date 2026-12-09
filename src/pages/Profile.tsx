import React from 'react'
import { useAuth } from '../contexts/AuthContext'
import { useTheme } from '../contexts/ThemeContext'
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Moon, Sun, Code2, Monitor } from 'lucide-react'

export function ProfilePage() {
  const { user } = useAuth()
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
              {user?.fullName?.charAt(0) || 'U'}
            </div>
            <div>
              <p className="text-lg font-semibold">{user?.fullName}</p>
              <p className="text-sm text-slate-500">{user?.email}</p>
              <div className="flex items-center gap-2 mt-1">
                {user?.lenoryId && <Badge variant="brand">{user.lenoryId}</Badge>}
                <Badge>{user?.platformRole || user?.role || 'student'}</Badge>
                {user?.subscriptionTier && <Badge variant="default">{user.subscriptionTier}</Badge>}
              </div>
            </div>
          </div>
          {user?.institution && (
            <p className="text-sm text-slate-500 mt-4">Institution: {user.institution}</p>
          )}
          <p className="text-xs text-slate-400 mt-3">
            Profile data syncs from your shared LENORY account.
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
          <CardTitle>Upcoming Modules</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
            <Code2 className="h-5 w-5 text-slate-400 mt-0.5" />
            <div>
              <p className="font-medium text-sm">Mobile Java IDE</p>
              <p className="text-xs text-slate-500">
                In-browser / mobile code editor with compile & run via isolated execution service (planned).
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
            <Monitor className="h-5 w-5 text-slate-400 mt-0.5" />
            <div>
              <p className="font-medium text-sm">LENORY Classroom Bridge</p>
              <p className="text-xs text-slate-500">
                Desktop companion app for VS Code, IntelliJ, and Eclipse code synchronization (planned).
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
