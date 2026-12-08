/**
 * Authentication service abstraction.
 * Mock mode for frontend prototype.
 * Replace implementations with Supabase Auth calls later.
 * Do NOT put service-role keys in frontend env.
 */

import type { User } from '../types'
import { DEMO_LECTURER, DEMO_STUDENTS } from '../data/mock'

const STORAGE_KEY = 'lenory_classroom_user'

export type AuthMode = 'mock'

export interface AuthService {
  getCurrentUser(): User | null
  signInWithEmail(email: string, password: string): Promise<User>
  signInWithGoogle(): Promise<User>
  signOut(): Promise<void>
  /** Demo helper: switch between lecturer and student personas */
  switchDemoRole(role: 'lecturer' | 'student', studentIndex?: number): User
}

class MockAuthService implements AuthService {
  getCurrentUser(): User | null {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return null
      return JSON.parse(raw) as User
    } catch {
      return null
    }
  }

  private persist(user: User | null) {
    if (user) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(user))
    } else {
      localStorage.removeItem(STORAGE_KEY)
    }
  }

  async signInWithEmail(email: string, _password: string): Promise<User> {
    // Mock: match known demo accounts
    const normalized = email.toLowerCase().trim()
    if (normalized.includes('adeola') || normalized.includes('lecturer')) {
      this.persist(DEMO_LECTURER)
      return DEMO_LECTURER
    }
    const student = DEMO_STUDENTS.find(
      (s) => s.email.toLowerCase() === normalized || s.lenoryId.toLowerCase() === normalized
    )
    if (student) {
      this.persist(student)
      return student
    }
    // Default to first student for any other email in demo
    const fallback = DEMO_STUDENTS[0]
    this.persist(fallback)
    return fallback
  }

  async signInWithGoogle(): Promise<User> {
    // Mock Google sign-in → lecturer for demo convenience
    this.persist(DEMO_LECTURER)
    return DEMO_LECTURER
  }

  async signOut(): Promise<void> {
    this.persist(null)
  }

  switchDemoRole(role: 'lecturer' | 'student', studentIndex = 0): User {
    const user = role === 'lecturer' ? DEMO_LECTURER : DEMO_STUDENTS[studentIndex % DEMO_STUDENTS.length]
    this.persist(user)
    return user
  }
}

export const authService: AuthService = new MockAuthService()
