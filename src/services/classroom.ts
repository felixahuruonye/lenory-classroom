/**
 * Classroom API service layer.
 * Uses central apiClient (attaches Supabase Bearer token to VITE_API_BASE_URL).
 * No mock data fallback — errors propagate to the UI.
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

export const classroomService = {
  async getMyClassrooms(_userId?: string): Promise<Classroom[]> {
    return api.get<Classroom[]>('/api/classroom')
  },

  async getClassroom(id: string): Promise<Classroom | null> {
    return api.get<Classroom | null>(`/api/classroom/${encodeURIComponent(id)}`)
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
    return api.post<Classroom>('/api/classroom', data)
  },

  async getInvitations(_userId?: string, classroomId?: string): Promise<Invitation[]> {
    const path = classroomId
      ? `/api/classroom/${encodeURIComponent(classroomId)}/invitations`
      : '/api/classroom/invitations'
    return api.get<Invitation[]>(path)
  },

  async createInvitation(data: {
    classroomId: string
    email?: string
    lenoryId?: string
  }): Promise<Invitation> {
    return api.post<Invitation>(
      `/api/classroom/${encodeURIComponent(data.classroomId)}/invitations`,
      {
        email: data.email,
        lenoryId: data.lenoryId,
      }
    )
  },

  async acceptInvitation(id: string): Promise<Invitation> {
    return api.post<Invitation>(`/api/classroom/invitations/${encodeURIComponent(id)}/accept`)
  },

  async declineInvitation(id: string): Promise<void> {
    return api.post<void>(`/api/classroom/invitations/${encodeURIComponent(id)}/decline`)
  },

  async getMembers(classroomId: string): Promise<ClassroomMember[]> {
    return api.get<ClassroomMember[]>(`/api/classroom/${encodeURIComponent(classroomId)}/members`)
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
    return api.get<PracticalSession[]>(path)
  },

  async getSession(id: string): Promise<PracticalSession | null> {
    return api.get<PracticalSession | null>(`/api/classroom/sessions/${encodeURIComponent(id)}`)
  },

  async scheduleSession(data: {
    classroomId: string
    title: string
    subject: string
    scheduledAt: string
  }): Promise<PracticalSession> {
    return api.post<PracticalSession>(
      `/api/classroom/${encodeURIComponent(data.classroomId)}/sessions`,
      data
    )
  },

  async startSession(id: string): Promise<PracticalSession> {
    return api.post<PracticalSession>(`/api/classroom/sessions/${encodeURIComponent(id)}/start`)
  },

  async endSession(id: string): Promise<PracticalSession> {
    return api.post<PracticalSession>(`/api/classroom/sessions/${encodeURIComponent(id)}/end`)
  },

  async pauseSession(id: string): Promise<PracticalSession> {
    return api.post<PracticalSession>(`/api/classroom/sessions/${encodeURIComponent(id)}/pause`)
  },

  async getFiles(classroomId: string): Promise<ClassroomFile[]> {
    return api.get<ClassroomFile[]>(`/api/classroom/${encodeURIComponent(classroomId)}/files`)
  },

  async getActivities(): Promise<ActivityItem[]> {
    return api.get<ActivityItem[]>('/api/classroom/activities')
  },

  async getCodeFiles(sessionId: string): Promise<CodeFile[]> {
    return api.get<CodeFile[]>(`/api/classroom/sessions/${encodeURIComponent(sessionId)}/code`)
  },

  async setCurrentCodeFile(sessionId: string, path: string): Promise<void> {
    await api.post(`/api/classroom/sessions/${encodeURIComponent(sessionId)}/sync`, {
      currentFile: path,
    })
  },

  async publishFile(sessionId: string, path: string, published: boolean): Promise<void> {
    await api.post(`/api/classroom/sessions/${encodeURIComponent(sessionId)}/code`, {
      path,
      isPublished: published,
    })
  },

  async getChat(sessionId: string): Promise<ChatMessage[]> {
    return api.get<ChatMessage[]>(`/api/classroom/sessions/${encodeURIComponent(sessionId)}/chat`)
  },

  async sendChatMessage(msg: { sessionId: string; content: string }): Promise<ChatMessage> {
    return api.post<ChatMessage>(
      `/api/classroom/sessions/${encodeURIComponent(msg.sessionId)}/chat`,
      { content: msg.content }
    )
  },

  async getAttendance(sessionId: string): Promise<AttendanceRecord[]> {
    return api.get<AttendanceRecord[]>(
      `/api/classroom/sessions/${encodeURIComponent(sessionId)}/attendance`
    )
  },

  async getBridgeStatus(sessionId: string): Promise<BridgeStatus> {
    return api.get<BridgeStatus>(`/api/classroom/sessions/${encodeURIComponent(sessionId)}/bridge`)
  },
}
