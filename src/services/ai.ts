/**
 * Classroom AI assistant service.
 * Mock responses only. Will connect to existing LENORY AI backend later.
 * Uses shared credit balance — do not create a separate wallet.
 */

export interface AIMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
}

const MOCK_RESPONSES: Record<string, string> = {
  default: `This is a **mock** response from the LENORY Classroom AI assistant.

In production, this panel will call the existing LENORY AI backend using your shared credit balance.

I can help with:
- Explaining the lecturer's current code
- Clarifying Java errors
- Summarizing today's practical
- Generating practice questions
- Explaining concepts in simpler language

Try asking about the code on screen!`,
  explain: `Looking at the current code in **Main.java**:

The program demonstrates **exception handling** with a try-catch-finally structure:

1. \`StudentManager\` loads existing records from a file.
2. User input creates a new \`Student\` object.
3. Custom \`StudentException\` is caught for domain errors.
4. A general \`Exception\` catch handles unexpected issues.
5. \`finally\` always closes the scanner.

This is a solid pattern for resource-safe file I/O in Java.`,
  error: `Common causes for the error you're seeing:

1. **FileNotFoundException** — the file path may be wrong or the file doesn't exist yet. The current code handles this by returning early on first run.
2. **NumberFormatException** — if GPA parsing fails, ensure the third column is a valid double.
3. Always validate inputs before constructing the \`Student\` object.

Would you like a short practice exercise on custom exceptions?`,
  summary: `**Lesson summary — Exception Handling & File I/O**

- Custom exceptions (\`StudentException\`) for domain errors
- try / catch / finally for safe resource management
- Reading and writing simple CSV-style text files
- Validating constructor arguments

Key takeaway: never ignore checked exceptions in production code; handle or propagate them deliberately.`,
}

export const aiService = {
  async ask(question: string, _context?: { code?: string; fileName?: string }): Promise<AIMessage> {
    await new Promise((r) => setTimeout(r, 800 + Math.random() * 600))
    const q = question.toLowerCase()
    let content = MOCK_RESPONSES.default
    if (q.includes('explain') || q.includes('what does') || q.includes('code')) {
      content = MOCK_RESPONSES.explain
    } else if (q.includes('error') || q.includes('exception') || q.includes('bug')) {
      content = MOCK_RESPONSES.error
    } else if (q.includes('summary') || q.includes('summarize') || q.includes('recap')) {
      content = MOCK_RESPONSES.summary
    }
    return {
      id: `ai-${Date.now()}`,
      role: 'assistant',
      content,
      timestamp: new Date().toISOString(),
    }
  },
}
