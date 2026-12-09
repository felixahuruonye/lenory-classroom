/**
 * Classroom AI assistant service.
 * Calls the LENORY AI backend endpoint using the user's Supabase Bearer token.
 */
import { api } from '../lib/apiClient'

export interface AIMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
}

export const aiService = {
  async ask(question: string, context?: { code?: string; fileName?: string }): Promise<AIMessage> {
    return api.post<AIMessage>('/api/classroom/ai', {
      question,
      code: context?.code,
      fileName: context?.fileName,
    })
  },
}
