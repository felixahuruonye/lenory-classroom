/**
 * Platform identity comes from LENORY (Supabase + GET /api/auth/user).
 * Classroom authority must come from ownership/membership (Stage 2B+),
 * not from User.platformRole alone.
 */

export type PlatformRole = 'student' | 'lecturer' | 'admin' | 'teacher' | string

/** Global LENORY account — not proof of classroom lecturer rights */
export interface User {
  id: string
  email: string
  fullName: string
  firstName?: string | null
  lastName?: string | null
  lenoryId?: string | null
  avatarUrl?: string | null
  profileImageUrl?: string | null
  /** Platform-level role from LENORY profile; do not use as classroom permission */
  platformRole?: PlatformRole
  subscriptionTier?: string
  institution?: string
  /**
   * @deprecated Demo/UI only. Prefer platformRole + membership.
   * Never use as server-side authorization proof.
   */
  role?: 'lecturer' | 'student' | 'admin'
}

export type ClassroomMemberRole = 'owner' | 'co-lecturer' | 'student'

export interface ClassroomPermissions {
  canManageClassroom: boolean
  canInvite: boolean
  canStartSession: boolean
  canPublishCode: boolean
  canShareScreen: boolean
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
  role: ClassroomMemberRole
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
  role: string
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

/** Map GET /api/auth/user JSON into Classroom User */
export function mapLenoryProfile(data: any): User {
  const first = data.firstName || data.first_name || ''
  const last = data.lastName || data.last_name || ''
  const full =
    [first, last].filter(Boolean).join(' ') ||
    data.fullName ||
    data.email ||
    'User'
  return {
    id: data.id,
    email: data.email || '',
    fullName: full,
    firstName: first || null,
    lastName: last || null,
    lenoryId: data.lenoryId || data.lenory_id || null,
    avatarUrl: data.profileImageUrl || data.profile_image_url || data.avatarUrl || null,
    profileImageUrl: data.profileImageUrl || data.profile_image_url || null,
    platformRole: data.role || 'student',
    subscriptionTier: data.subscriptionTier || data.subscription_tier || 'free',
    role: data.role === 'admin' ? 'admin' : data.role === 'lecturer' || data.role === 'teacher' ? 'lecturer' : 'student',
  }
}
