/**
 * Classroom API service layer.
 * Uses central apiClient (attaches Supabase Bearer token to VITE_API_BASE_URL or Vite /api proxy).
 * Normalizes backend JSON responses cleanly with no mock data fallback.
 */

import type {
  Classroom,
  ClassroomMemberRole,
  ClassroomPermissions,
  Invitation,
  ClassroomMember,
  PracticalSession,
  ClassroomFile,
  ActivityItem,
  CodeFile,
  ChatMessage,
  AttendanceRecord,
  BridgeStatus,
} from '../types'
import { api } from '../lib/apiClient'

function normalizeClassroom(raw: any): Classroom {
  return {
    id: raw.id,
    name: raw.name,
    subject: raw.subject,
    courseCode: raw.courseCode ?? raw.course_code ?? undefined,
    description: raw.description ?? '',
    institution: raw.institution ?? undefined,
    imageUrl: raw.imageUrl ?? raw.image_url ?? undefined,
    visibility: raw.visibility || 'invite-only',
    lecturerId: raw.lecturerId ?? raw.lecturer_id ?? '',
    lecturerName: raw.lecturerName ?? raw.lecturer_name ?? 'Lecturer',
    studentCount: Number(raw.studentCount ?? raw.memberCount ?? 0),
    status: raw.status || 'active',
    createdAt: raw.createdAt ?? raw.created_at ?? new Date().toISOString(),
    nextSessionAt: raw.nextSessionAt ?? raw.next_session_at ?? undefined,
  }
}

function normalizeMember(raw: any): ClassroomMember {
  return {
    id: raw.id,
    userId: raw.userId ?? raw.user_id ?? '',
    fullName: raw.fullName ?? raw.name ?? raw.email ?? 'Member',
    email: raw.email ?? '',
    lenoryId: raw.lenoryId ?? raw.lenory_id ?? '—',
    status: raw.status || 'active',
    joinedAt: raw.joinedAt ?? raw.joined_at ?? new Date().toISOString(),
    role: (raw.role || 'student') as ClassroomMemberRole,
  }
}

function normalizeSession(raw: any): PracticalSession {
  return {
    id: raw.id,
    classroomId: raw.classroomId ?? raw.classroom_id ?? '',
    classroomName: raw.classroomName ?? '',
    title: raw.title ?? '',
    subject: raw.subject ?? '',
    scheduledAt: raw.scheduledAt ?? raw.scheduled_at ?? new Date().toISOString(),
    startedAt: raw.startedAt ?? raw.started_at ?? undefined,
    endedAt: raw.endedAt ?? raw.ended_at ?? undefined,
    status: raw.status || 'scheduled',
    studentCount: Number(raw.studentCount ?? 0),
    recordingEnabled: Boolean(raw.recordingEnabled ?? raw.recording_enabled),
    bridgeConnected: Boolean(raw.bridgeConnected),
  }
}

function normalizeInvitation(raw: any): Invitation {
  return {
    id: raw.id,
    classroomId: raw.classroomId ?? raw.classroom_id ?? '',
    classroomName: raw.classroomName ?? 'Classroom',
    subject: raw.subject ?? '',
    lecturerName: raw.lecturerName ?? 'Lecturer',
    invitedEmail: raw.invitedEmail ?? raw.invited_email ?? undefined,
    invitedLenoryId: raw.invitedLenoryId ?? raw.invited_lenory_id ?? undefined,
    status: raw.status || 'pending',
    createdAt: raw.createdAt ?? raw.created_at ?? new Date().toISOString(),
    expiresAt: raw.expiresAt ?? raw.expires_at ?? new Date().toISOString(),
  }
}

function normalizeFile(raw: any): ClassroomFile {
  return {
    id: raw.id,
    classroomId: raw.classroomId ?? raw.classroom_id ?? '',
    name: raw.name ?? 'Untitled file',
    size: Number(raw.size ?? raw.fileSize ?? raw.file_size ?? 0),
    type: raw.type ?? raw.fileType ?? raw.file_type ?? 'file',
    uploadedBy: raw.uploadedBy ?? raw.uploaded_by ?? 'Lecturer',
    uploadedAt: raw.uploadedAt ?? raw.createdAt ?? raw.created_at ?? new Date().toISOString(),
    url: raw.url ?? raw.fileUrl ?? raw.file_url ?? undefined,
  }
}

function normalizeActivity(raw: any): ActivityItem {
  return {
    id: raw.id,
    type: raw.type || 'join',
    message: raw.message ?? '',
    timestamp: raw.timestamp ?? raw.createdAt ?? raw.created_at ?? new Date().toISOString(),
    classroomId: raw.classroomId ?? raw.classroom_id ?? undefined,
    classroomName: raw.classroomName ?? undefined,
  }
}

function normalizeChatMessage(raw: any): ChatMessage {
  return {
    id: raw.id,
    sessionId: raw.sessionId ?? raw.session_id ?? '',
    userId: raw.userId ?? raw.user_id ?? '',
    userName: raw.userName ?? raw.user_name ?? 'Member',
    role: raw.role || 'student',
    content: raw.content ?? '',
    timestamp: raw.timestamp ?? raw.createdAt ?? raw.created_at ?? new Date().toISOString(),
    isAnnouncement: Boolean(raw.isAnnouncement ?? raw.is_announcement),
  }
}

function normalizeCodeFile(raw: any): CodeFile {
  return {
    path: raw.path ?? raw.name ?? 'Main.java',
    name: raw.name ?? raw.path ?? 'Main.java',
    language: raw.language || 'plaintext',
    content: raw.content ?? '',
    isPublished: Boolean(raw.isPublished ?? raw.is_published),
  }
}

export const classroomService = {
  async getMyClassrooms(_userId?: string): Promise<Classroom[]> {
    const rows = await api.get<any[]>('/api/classroom')
    return (Array.isArray(rows) ? rows : []).map(normalizeClassroom)
  },

  async getPublicClassrooms(): Promise<(Classroom & { isJoined?: boolean; scheduledSessions?: PracticalSession[] })[]> {
    try {
      const rows = await api.get<any[]>('/api/classroom/public')
      return (Array.isArray(rows) ? rows : []).map((raw) => ({
        ...normalizeClassroom(raw),
        isJoined: Boolean(raw.isJoined ?? raw.joined),
        scheduledSessions: Array.isArray(raw.scheduledSessions)
          ? raw.scheduledSessions.map(normalizeSession)
          : [],
      }))
    } catch (err: any) {
      if (err?.status === 404) return []
      throw err
    }
  },

  async getClassroomPreview(
    id: string
  ): Promise<{ classroom: Classroom; scheduledSessions: PracticalSession[]; isMember: boolean } | null> {
    try {
      const raw = await api.get<any>(`/api/classroom/preview/${encodeURIComponent(id)}`)
      if (!raw?.classroom) return null
      return {
        classroom: normalizeClassroom(raw.classroom),
        scheduledSessions: Array.isArray(raw.scheduledSessions)
          ? raw.scheduledSessions.map(normalizeSession)
          : [],
        isMember: Boolean(raw.isMember),
      }
    } catch (err: any) {
      if (err?.status === 404) return null
      throw err
    }
  },

  async joinClassroomByLink(
    classroomId: string,
    options?: { viaLink?: boolean }
  ): Promise<Classroom> {
    const raw = await api.post<any>(
      `/api/classroom/${encodeURIComponent(classroomId)}/join`,
      { viaLink: Boolean(options?.viaLink) }
    )
    return normalizeClassroom(raw?.classroom ?? raw)
  },

  async getClassroom(id: string): Promise<Classroom | null> {
    const raw = await api.get<any>(`/api/classroom/${encodeURIComponent(id)}`)
    return raw ? normalizeClassroom(raw) : null
  },

  async updateClassroom(
    id: string,
    updates: {
      name?: string
      subject?: string
      courseCode?: string | null
      description?: string
      institution?: string | null
      visibility?: Classroom['visibility']
    }
  ): Promise<Classroom> {
    const raw = await api.patch<any>(`/api/classroom/${encodeURIComponent(id)}`, updates)
    return normalizeClassroom(raw)
  },

  async getMembership(
    classroomId: string
  ): Promise<{ role: ClassroomMemberRole; permissions: ClassroomPermissions }> {
    return api.get<{ role: ClassroomMemberRole; permissions: ClassroomPermissions }>(
      `/api/classroom/${encodeURIComponent(classroomId)}/membership`
    )
  },

  async joinSession(sessionId: string): Promise<void> {
    await api.post(`/api/classroom/sessions/${encodeURIComponent(sessionId)}/join`)
  },

  async createClassroom(data: {
    name: string
    subject: string
    courseCode?: string
    description: string
    institution?: string
    visibility: Classroom['visibility']
  }): Promise<Classroom> {
    const raw = await api.post<any>('/api/classroom', data)
    return normalizeClassroom(raw)
  },

  async getInvitations(_userId?: string, classroomId?: string): Promise<Invitation[]> {
    const path = classroomId
      ? `/api/classroom/${encodeURIComponent(classroomId)}/invitations`
      : '/api/classroom/invitations'
    const rows = await api.get<any[]>(path)
    return (Array.isArray(rows) ? rows : []).map(normalizeInvitation)
  },

  async createInvitation(data: {
    classroomId: string
    email?: string
    lenoryId?: string
  }): Promise<Invitation> {
    const raw = await api.post<any>(
      `/api/classroom/${encodeURIComponent(data.classroomId)}/invitations`,
      {
        email: data.email,
        lenoryId: data.lenoryId,
      }
    )
    return normalizeInvitation(raw)
  },

  async acceptInvitation(id: string): Promise<Invitation> {
    const raw = await api.post<any>(`/api/classroom/invitations/${encodeURIComponent(id)}/accept`)
    return normalizeInvitation(raw)
  },

  async declineInvitation(id: string): Promise<void> {
    await api.post<void>(`/api/classroom/invitations/${encodeURIComponent(id)}/decline`)
  },

  async getMembers(classroomId: string): Promise<ClassroomMember[]> {
    const rows = await api.get<any[]>(`/api/classroom/${encodeURIComponent(classroomId)}/members`)
    return (Array.isArray(rows) ? rows : []).map(normalizeMember)
  },

  async removeMember(classroomId: string, memberId: string): Promise<void> {
    return api.delete<void>(
      `/api/classroom/${encodeURIComponent(classroomId)}/members/${encodeURIComponent(memberId)}`
    )
  },

  async getSessions(classroomId?: string): Promise<PracticalSession[]> {
    const path = classroomId
      ? `/api/classroom/${encodeURIComponent(classroomId)}/sessions`
      : '/api/classroom/sessions'
    const rows = await api.get<any[]>(path)
    return (Array.isArray(rows) ? rows : []).map(normalizeSession)
  },

  async getSession(id: string): Promise<PracticalSession | null> {
    const raw = await api.get<any>(`/api/classroom/sessions/${encodeURIComponent(id)}`)
    return raw ? normalizeSession(raw) : null
  },

  async scheduleSession(data: {
    classroomId: string
    title: string
    subject: string
    scheduledAt: string
  }): Promise<PracticalSession> {
    const raw = await api.post<any>(
      `/api/classroom/${encodeURIComponent(data.classroomId)}/sessions`,
      data
    )
    return normalizeSession(raw)
  },

  async startSession(id: string): Promise<PracticalSession> {
    const raw = await api.post<any>(`/api/classroom/sessions/${encodeURIComponent(id)}/start`)
    return normalizeSession(raw)
  },

  async endSession(id: string): Promise<PracticalSession> {
    const raw = await api.post<any>(`/api/classroom/sessions/${encodeURIComponent(id)}/end`)
    return normalizeSession(raw)
  },

  async pauseSession(id: string): Promise<PracticalSession> {
    const raw = await api.post<any>(`/api/classroom/sessions/${encodeURIComponent(id)}/pause`)
    return normalizeSession(raw)
  },

  async getFiles(classroomId: string): Promise<ClassroomFile[]> {
    const rows = await api.get<any[]>(`/api/classroom/${encodeURIComponent(classroomId)}/files`)
    return (Array.isArray(rows) ? rows : []).map(normalizeFile)
  },

  async getActivities(): Promise<ActivityItem[]> {
    const rows = await api.get<any[]>('/api/classroom/activities')
    return (Array.isArray(rows) ? rows : []).map(normalizeActivity)
  },

  async getSessionCodeState(
    sessionId: string
  ): Promise<{ files: CodeFile[]; currentFile: string | null }> {
    const payload = await api.get<any>(
      `/api/classroom/sessions/${encodeURIComponent(sessionId)}/code`
    )
    if (Array.isArray(payload)) {
      return { files: payload.map(normalizeCodeFile), currentFile: payload[0]?.path ?? null }
    }
    const files = Array.isArray(payload?.files) ? payload.files.map(normalizeCodeFile) : []
    return {
      files,
      currentFile: payload?.currentFile ?? null,
    }
  },

  async getCodeFiles(sessionId: string): Promise<CodeFile[]> {
    const { files } = await this.getSessionCodeState(sessionId)
    return files
  },

  async saveCodeFile(
    sessionId: string,
    file: { path: string; name: string; language?: string; content: string; isPublished?: boolean }
  ): Promise<CodeFile> {
    const raw = await api.post<any>(
      `/api/classroom/sessions/${encodeURIComponent(sessionId)}/code`,
      file
    )
    return normalizeCodeFile(raw)
  },

  async setCurrentCodeFile(sessionId: string, path: string): Promise<void> {
    await api.post(`/api/classroom/sessions/${encodeURIComponent(sessionId)}/sync`, {
      currentFile: path,
    })
  },

  async publishFile(sessionId: string, file: CodeFile, published: boolean): Promise<CodeFile> {
    return this.saveCodeFile(sessionId, {
      path: file.path,
      name: file.name,
      language: file.language,
      content: file.content,
      isPublished: published,
    })
  },

  async getChat(sessionId: string): Promise<ChatMessage[]> {
    const rows = await api.get<any[]>(
      `/api/classroom/sessions/${encodeURIComponent(sessionId)}/chat`
    )
    return (Array.isArray(rows) ? rows : []).map(normalizeChatMessage)
  },

  async sendChatMessage(msg: { sessionId: string; content: string }): Promise<ChatMessage> {
    const raw = await api.post<any>(
      `/api/classroom/sessions/${encodeURIComponent(msg.sessionId)}/chat`,
      { content: msg.content }
    )
    return normalizeChatMessage(raw)
  },

  async getAttendance(sessionId: string): Promise<AttendanceRecord[]> {
    const rows = await api.get<any[]>(
      `/api/classroom/sessions/${encodeURIComponent(sessionId)}/attendance`
    )
    return Array.isArray(rows) ? rows : []
  },

  async getBridgeStatus(sessionId: string): Promise<BridgeStatus> {
    return api.get<BridgeStatus>(`/api/classroom/sessions/${encodeURIComponent(sessionId)}/bridge`)
  },
}
