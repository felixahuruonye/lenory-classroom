export type UserRole = 'lecturer' | 'student' | 'admin'

export interface User {
  id: string
  email: string
  fullName: string
  lenoryId: string
  avatarUrl?: string
  role: UserRole
  institution?: string
}

export interface Classroom {
  id: string
  name: string
  subject: string
  courseCode?: string
  description: string
  institution?: string
  imageUrl?: string
  visibility: 'private' | 'invite-only' | 'public'
  lecturerId: string
  lecturerName: string
  studentCount: number
  status: 'active' | 'archived'
  createdAt: string
  nextSessionAt?: string
}

export interface Invitation {
  id: string
  classroomId: string
  classroomName: string
  subject: string
  lecturerName: string
  invitedEmail?: string
  invitedLenoryId?: string
  status: 'pending' | 'accepted' | 'declined' | 'expired'
  createdAt: string
  expiresAt: string
}

export interface ClassroomMember {
  id: string
  userId: string
  fullName: string
  email: string
  lenoryId: string
  status: 'active' | 'removed'
  joinedAt: string
  role: 'student' | 'co-lecturer'
}

export type SessionStatus = 'scheduled' | 'live' | 'paused' | 'ended'

export interface PracticalSession {
  id: string
  classroomId: string
  classroomName: string
  title: string
  subject: string
  scheduledAt: string
  startedAt?: string
  endedAt?: string
  status: SessionStatus
  studentCount: number
  recordingEnabled: boolean
  bridgeConnected: boolean
}

export interface CodeFile {
  path: string
  name: string
  language: string
  content: string
  isPublished: boolean
}

export interface CodeSyncState {
  currentFile: string | null
  files: CodeFile[]
  lastSyncedAt: string | null
  followLecturer: boolean
}

export interface ChatMessage {
  id: string
  sessionId: string
  userId: string
  userName: string
  role: UserRole
  content: string
  timestamp: string
  isAnnouncement?: boolean
}

export interface AttendanceRecord {
  id: string
  sessionId: string
  userId: string
  userName: string
  joinedAt: string
  leftAt?: string
  durationMinutes?: number
}

export interface ClassroomFile {
  id: string
  classroomId: string
  name: string
  size: number
  type: string
  uploadedBy: string
  uploadedAt: string
  url?: string
}

export interface BridgeStatus {
  connected: boolean
  projectPath?: string
  lastSyncAt?: string
  editor?: string
}

export interface ActivityItem {
  id: string
  type: 'join' | 'invite_accepted' | 'session_ended' | 'file_shared' | 'session_started'
  message: string
  timestamp: string
  classroomId?: string
  classroomName?: string
}
