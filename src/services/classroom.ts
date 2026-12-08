/**
 * Classroom API service layer.
 * All methods currently use mock data.
 * Future: replace with fetch calls to /api/classroom/* endpoints.
 * Base URL from VITE_API_BASE_URL env variable.
 */

import type {
  Classroom,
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
import {
  MOCK_CLASSROOMS,
  MOCK_INVITATIONS,
  MOCK_MEMBERS,
  MOCK_SESSIONS,
  MOCK_FILES,
  MOCK_ACTIVITIES,
  MOCK_JAVA_FILES,
  MOCK_CHAT,
  MOCK_ATTENDANCE,
} from '../data/mock'

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api'

// In-memory mutable store for demo interactivity
let classrooms = [...MOCK_CLASSROOMS]
let invitations = [...MOCK_INVITATIONS]
let members = [...MOCK_MEMBERS]
let sessions = [...MOCK_SESSIONS]
let files = [...MOCK_FILES]
let activities = [...MOCK_ACTIVITIES]
let chatMessages = [...MOCK_CHAT]
let codeFiles = [...MOCK_JAVA_FILES]
let currentCodePath = 'Java-Practical/Main.java'
let bridgeStatus: BridgeStatus = {
  connected: true,
  projectPath: 'C:\\Users\\Adeola\\Projects\\Java-Practical',
  lastSyncAt: new Date().toISOString(),
  editor: 'IntelliJ IDEA',
}
let screenSharing = true

function delay(ms = 300) {
  return new Promise((r) => setTimeout(r, ms))
}

export const classroomService = {
  async getMyClassrooms(_userId: string): Promise<Classroom[]> {
    await delay()
    return classrooms.filter((c) => c.status === 'active')
  },

  async getClassroom(id: string): Promise<Classroom | null> {
    await delay()
    return classrooms.find((c) => c.id === id) ?? null
  },

  async createClassroom(data: {
    name: string
    subject: string
    courseCode?: string
    description: string
    institution?: string
    visibility: Classroom['visibility']
    lecturerId: string
    lecturerName: string
  }): Promise<Classroom> {
    await delay(500)
    const classroom: Classroom = {
      id: `cls-${Date.now()}`,
      name: data.name,
      subject: data.subject,
      courseCode: data.courseCode,
      description: data.description,
      institution: data.institution,
      visibility: data.visibility,
      lecturerId: data.lecturerId,
      lecturerName: data.lecturerName,
      studentCount: 0,
      status: 'active',
      createdAt: new Date().toISOString(),
    }
    classrooms = [classroom, ...classrooms]
    activities = [
      {
        id: `act-${Date.now()}`,
        type: 'session_started',
        message: `Classroom "${classroom.name}" created`,
        timestamp: new Date().toISOString(),
        classroomId: classroom.id,
        classroomName: classroom.name,
      },
      ...activities,
    ]
    return classroom
  },

  async getInvitations(userId?: string, classroomId?: string): Promise<Invitation[]> {
    await delay()
    let list = invitations
    if (classroomId) list = list.filter((i) => i.classroomId === classroomId)
    if (userId) {
      // student view: pending for them
      list = list.filter(
        (i) =>
          i.status === 'pending' ||
          i.invitedLenoryId === 'LEN-90122' ||
          i.invitedEmail?.includes('chioma')
      )
    }
    return list
  },

  async createInvitation(data: {
    classroomId: string
    classroomName: string
    subject: string
    lecturerName: string
    email?: string
    lenoryId?: string
  }): Promise<Invitation> {
    await delay(400)
    const inv: Invitation = {
      id: `inv-${Date.now()}`,
      classroomId: data.classroomId,
      classroomName: data.classroomName,
      subject: data.subject,
      lecturerName: data.lecturerName,
      invitedEmail: data.email,
      invitedLenoryId: data.lenoryId,
      status: 'pending',
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
    }
    invitations = [inv, ...invitations]
    return inv
  },

  async acceptInvitation(id: string): Promise<Invitation> {
    await delay(400)
    invitations = invitations.map((i) =>
      i.id === id ? { ...i, status: 'accepted' as const } : i
    )
    const inv = invitations.find((i) => i.id === id)!
    return inv
  },

  async declineInvitation(id: string): Promise<void> {
    await delay(300)
    invitations = invitations.map((i) =>
      i.id === id ? { ...i, status: 'declined' as const } : i
    )
  },

  async getMembers(classroomId: string): Promise<ClassroomMember[]> {
    await delay()
    if (classroomId === 'cls-1') return members
    return members.slice(0, 2)
  },

  async removeMember(memberId: string): Promise<void> {
    await delay(300)
    members = members.map((m) =>
      m.id === memberId ? { ...m, status: 'removed' as const } : m
    )
  },

  async getSessions(classroomId?: string): Promise<PracticalSession[]> {
    await delay()
    if (classroomId) return sessions.filter((s) => s.classroomId === classroomId)
    return sessions
  },

  async getSession(id: string): Promise<PracticalSession | null> {
    await delay()
    return sessions.find((s) => s.id === id) ?? null
  },

  async scheduleSession(data: {
    classroomId: string
    classroomName: string
    title: string
    subject: string
    scheduledAt: string
  }): Promise<PracticalSession> {
    await delay(400)
    const session: PracticalSession = {
      id: `ses-${Date.now()}`,
      ...data,
      status: 'scheduled',
      studentCount: 0,
      recordingEnabled: true,
      bridgeConnected: false,
    }
    sessions = [session, ...sessions]
    return session
  },

  async startSession(id: string): Promise<PracticalSession> {
    await delay(400)
    sessions = sessions.map((s) =>
      s.id === id
        ? { ...s, status: 'live' as const, startedAt: new Date().toISOString() }
        : s
    )
    return sessions.find((s) => s.id === id)!
  },

  async endSession(id: string): Promise<PracticalSession> {
    await delay(400)
    sessions = sessions.map((s) =>
      s.id === id
        ? { ...s, status: 'ended' as const, endedAt: new Date().toISOString() }
        : s
    )
    screenSharing = false
    return sessions.find((s) => s.id === id)!
  },

  async pauseSession(id: string): Promise<PracticalSession> {
    await delay(200)
    sessions = sessions.map((s) =>
      s.id === id ? { ...s, status: 'paused' as const } : s
    )
    return sessions.find((s) => s.id === id)!
  },

  async getFiles(classroomId: string): Promise<ClassroomFile[]> {
    await delay()
    return files.filter((f) => f.classroomId === classroomId)
  },

  async getActivities(): Promise<ActivityItem[]> {
    await delay()
    return activities
  },

  async getCodeFiles(): Promise<CodeFile[]> {
    await delay(100)
    return codeFiles
  },

  async getCurrentCodeFile(): Promise<CodeFile | null> {
    await delay(50)
    return codeFiles.find((f) => f.path === currentCodePath) ?? codeFiles[0] ?? null
  },

  setCurrentCodeFile(path: string) {
    currentCodePath = path
  },

  publishFile(path: string, published: boolean) {
    codeFiles = codeFiles.map((f) =>
      f.path === path ? { ...f, isPublished: published } : f
    )
  },

  async getChat(sessionId: string): Promise<ChatMessage[]> {
    await delay(100)
    return chatMessages.filter((m) => m.sessionId === sessionId)
  },

  async sendChatMessage(msg: Omit<ChatMessage, 'id' | 'timestamp'>): Promise<ChatMessage> {
    await delay(150)
    const message: ChatMessage = {
      ...msg,
      id: `msg-${Date.now()}`,
      timestamp: new Date().toISOString(),
    }
    chatMessages = [...chatMessages, message]
    return message
  },

  async getAttendance(sessionId: string): Promise<AttendanceRecord[]> {
    await delay()
    return MOCK_ATTENDANCE.filter((a) => a.sessionId === sessionId)
  },

  getBridgeStatus(): BridgeStatus {
    return bridgeStatus
  },

  setBridgeConnected(connected: boolean) {
    bridgeStatus = {
      ...bridgeStatus,
      connected,
      lastSyncAt: connected ? new Date().toISOString() : bridgeStatus.lastSyncAt,
    }
  },

  isScreenSharing(): boolean {
    return screenSharing
  },

  setScreenSharing(value: boolean) {
    screenSharing = value
  },

  // Placeholder for future endpoints documentation
  endpoints: {
    me: `${API_BASE}/classroom/me`,
    create: `${API_BASE}/classroom`,
    list: `${API_BASE}/classroom`,
    invitations: `${API_BASE}/classroom/invitations`,
    acceptInvitation: (id: string) => `${API_BASE}/classroom/invitations/${id}/accept`,
    sessions: `${API_BASE}/classroom/sessions`,
    joinSession: (id: string) => `${API_BASE}/classroom/sessions/${id}/join`,
    endSession: (id: string) => `${API_BASE}/classroom/sessions/${id}/end`,
    sync: (id: string) => `${API_BASE}/classroom/sessions/${id}/sync`,
    code: (id: string) => `${API_BASE}/classroom/sessions/${id}/code`,
    entitlements: `${API_BASE}/classroom/entitlements`,
  },
}
