import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from './contexts/AuthContext'
import { BackendStatusProvider } from './contexts/BackendStatusContext'
import { ThemeProvider } from './contexts/ThemeContext'
import { ToastProvider } from './components/ui/Toast'
import { ProtectedRoute } from './components/ProtectedRoute'
import { AppLayout } from './layouts/AppLayout'
import { LoginPage } from './pages/Login'
import { AuthCallbackPage } from './pages/AuthCallback'
import { DashboardPage } from './pages/Dashboard'
import { ClassroomsPage } from './pages/Classrooms'
import { CreateClassroomPage } from './pages/CreateClassroom'
import { ClassroomDetailPage } from './pages/ClassroomDetail'
import { LiveClassroomPage } from './pages/LiveClassroom'
import { InvitationsPage } from './pages/Invitations'
import { ProfilePage } from './pages/Profile'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
})

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <BackendStatusProvider>
          <AuthProvider>
            <ToastProvider>
              <BrowserRouter>
                <Routes>
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/auth/callback" element={<AuthCallbackPage />} />

                  <Route
                    element={
                      <ProtectedRoute>
                        <AppLayout />
                      </ProtectedRoute>
                    }
                  >
                    <Route path="/dashboard" element={<DashboardPage />} />
                    <Route path="/classrooms" element={<ClassroomsPage />} />
                    <Route path="/classrooms/create" element={<CreateClassroomPage />} />
                    <Route path="/classrooms/:id" element={<ClassroomDetailPage />} />
                    <Route path="/invitations" element={<InvitationsPage />} />
                    <Route path="/profile" element={<ProfilePage />} />
                  </Route>

                  {/* Live classroom is full-screen — outside AppLayout */}
                  <Route
                    path="/classrooms/:id/live"
                    element={
                      <ProtectedRoute>
                        <LiveClassroomPage />
                      </ProtectedRoute>
                    }
                  />

                  <Route path="/" element={<Navigate to="/dashboard" replace />} />
                  <Route path="*" element={<Navigate to="/dashboard" replace />} />
                </Routes>
              </BrowserRouter>
            </ToastProvider>
          </AuthProvider>
        </BackendStatusProvider>
      </ThemeProvider>
    </QueryClientProvider>
  )
}
