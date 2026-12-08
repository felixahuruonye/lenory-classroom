import React, { useEffect, useState, useRef } from 'react'
import { useParams, useSearchParams, Link } from 'react-router-dom'
import {
  Monitor,
  Code2,
  MessageSquare,
  Users,
  Maximize2,
  Minimize2,
  Share2,
  Square,
  Pause,
  Play,
  Send,
  Copy,
  Check,
  ChevronRight,
  FileCode,
  Wifi,
  WifiOff,
  Bot,
  X,
  ArrowLeft,
  Settings2,
  Eye,
  EyeOff,
  Folder,
  FolderOpen,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { classroomService } from '../services/classroom'
import { aiService, type AIMessage } from '../services/ai'
import type { PracticalSession, CodeFile, ChatMessage, BridgeStatus } from '../types'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { cn, formatTime } from '../lib/utils'
import { useToast } from '../components/ui/Toast'

type ViewMode = 'screen' | 'code' | 'split'
type MobileTab = 'screen' | 'code' | 'chat' | 'people'

export function LiveClassroomPage() {
  const { id } = useParams<{ id: string }>()
  const [searchParams] = useSearchParams()
  const sessionId = searchParams.get('session') || 'ses-live'
  const { user, isLecturer } = useAuth()
  const { toast } = useToast()

  const [session, setSession] = useState<PracticalSession | null>(null)
  const [files, setFiles] = useState<CodeFile[]>([])
  const [currentFile, setCurrentFile] = useState<CodeFile | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [bridge, setBridge] = useState<BridgeStatus>(classroomService.getBridgeStatus())
  const [screenSharing, setScreenSharing] = useState(true)
  const [viewMode, setViewMode] = useState<ViewMode>('split')
  const [mobileTab, setMobileTab] = useState<MobileTab>('code')
  const [followLecturer, setFollowLecturer] = useState(true)
  const [chatInput, setChatInput] = useState('')
  const [aiOpen, setAiOpen] = useState(false)
  const [aiMessages, setAiMessages] = useState<AIMessage[]>([])
  const [aiInput, setAiInput] = useState('')
  const [aiLoading, setAiLoading] = useState(false)
  const [copied, setCopied] = useState(false)
  const [fontSize, setFontSize] = useState(13)
  const [participantsOpen, setParticipantsOpen] = useState(true)
  const [duration, setDuration] = useState(0)
  const chatEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    async function load() {
      const [s, f, c, msg] = await Promise.all([
        classroomService.getSession(sessionId),
        classroomService.getCodeFiles(),
        classroomService.getCurrentCodeFile(),
        classroomService.getChat(sessionId),
      ])
      setSession(s)
      setFiles(f)
      setCurrentFile(c)
      setMessages(msg)
      setScreenSharing(classroomService.isScreenSharing())
      setBridge(classroomService.getBridgeStatus())
    }
    load()
  }, [sessionId])

  useEffect(() => {
    if (!session?.startedAt) return
    const start = new Date(session.startedAt).getTime()
    const tick = () => setDuration(Math.floor((Date.now() - start) / 1000))
    tick()
    const iv = setInterval(tick, 1000)
    return () => clearInterval(iv)
  }, [session?.startedAt])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const formatDuration = (secs: number) => {
    const h = Math.floor(secs / 3600)
    const m = Math.floor((secs % 3600) / 60)
    const s = secs % 60
    return h > 0
      ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
      : `${m}:${String(s).padStart(2, '0')}`
  }

  const selectFile = (file: CodeFile) => {
    setCurrentFile(file)
    classroomService.setCurrentCodeFile(file.path)
    if (isLecturer) {
      toast(`Now teaching: ${file.name}`, 'info')
    }
  }

  const sendMessage = async () => {
    if (!chatInput.trim() || !user) return
    const msg = await classroomService.sendChatMessage({
      sessionId,
      userId: user.id,
      userName: user.fullName,
      role: user.role || user.platformRole || 'student',
      content: chatInput.trim(),
    })
    setMessages((m) => [...m, msg])
    setChatInput('')
  }

  const askAI = async () => {
    if (!aiInput.trim()) return
    const q = aiInput.trim()
    setAiInput('')
    setAiMessages((m) => [
      ...m,
      { id: `u-${Date.now()}`, role: 'user', content: q, timestamp: new Date().toISOString() },
    ])
    setAiLoading(true)
    const res = await aiService.ask(q, {
      code: currentFile?.content,
      fileName: currentFile?.name,
    })
    setAiMessages((m) => [...m, res])
    setAiLoading(false)
  }

  const copyCode = () => {
    if (!currentFile) return
    navigator.clipboard?.writeText(currentFile.content)
    setCopied(true)
    toast('Code copied', 'success')
    setTimeout(() => setCopied(false), 2000)
  }

  const toggleScreenShare = () => {
    const next = !screenSharing
    classroomService.setScreenSharing(next)
    setScreenSharing(next)
    toast(next ? 'Screen sharing started' : 'Screen sharing stopped', 'info')
  }

  const toggleBridge = () => {
    const next = !bridge.connected
    classroomService.setBridgeConnected(next)
    setBridge(classroomService.getBridgeStatus())
    toast(next ? 'Bridge connected (mock)' : 'Bridge disconnected', 'info')
  }

  const endSession = async () => {
    if (!session) return
    await classroomService.endSession(session.id)
    toast('Session ended', 'success')
    window.location.href = `/classrooms/${id}`
  }

  const publishedFiles = files.filter((f) => f.isPublished || isLecturer)

  // Build file tree
  const tree: Record<string, CodeFile[]> = {}
  publishedFiles.forEach((f) => {
    const parts = f.path.split('/')
    const folder = parts.length > 1 ? parts[0] : 'root'
    if (!tree[folder]) tree[folder] = []
    tree[folder].push(f)
  })

  const CodeViewer = () => (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 rounded-lg overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2 border-b border-slate-800 bg-slate-900">
        <div className="flex items-center gap-2 min-w-0">
          <FileCode className="h-4 w-4 text-brand-400 shrink-0" />
          <span className="text-sm font-medium truncate">{currentFile?.name || 'No file'}</span>
          {currentFile && (
            <Badge variant="brand" className="text-[10px]">
              {currentFile.language}
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-1">
          {!isLecturer && (
            <button
              onClick={() => setFollowLecturer(!followLecturer)}
              className={cn(
                'flex items-center gap-1 px-2 py-1 rounded text-xs',
                followLecturer ? 'bg-brand-600 text-white' : 'bg-slate-800 text-slate-400'
              )}
            >
              {followLecturer ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
              Follow
            </button>
          )}
          <button
            onClick={() => setFontSize((s) => Math.min(18, s + 1))}
            className="px-2 py-1 text-xs text-slate-400 hover:text-white"
          >
            A+
          </button>
          <button
            onClick={() => setFontSize((s) => Math.max(11, s - 1))}
            className="px-2 py-1 text-xs text-slate-400 hover:text-white"
          >
            A-
          </button>
          <button onClick={copyCode} className="p-1.5 rounded hover:bg-slate-800 text-slate-400">
            {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
          </button>
        </div>
      </div>
      <div className="flex-1 overflow-auto code-viewer p-2" style={{ fontSize }}>
        {currentFile ? (
          currentFile.content.split('\n').map((line, i) => (
            <div key={i} className="code-line hover:bg-slate-900/50">
              <span className="code-line-number">{i + 1}</span>
              <span className="code-line-content">{line || ' '}</span>
            </div>
          ))
        ) : (
          <p className="text-slate-500 p-4">No synchronized file</p>
        )}
      </div>
      <div className="px-3 py-1.5 border-t border-slate-800 bg-slate-900 text-[11px] text-slate-500 flex items-center justify-between">
        <span>
          {bridge.connected ? (
            <span className="text-emerald-400 flex items-center gap-1">
              <Wifi className="h-3 w-3" /> Bridge synced
            </span>
          ) : (
            <span className="flex items-center gap-1">
              <WifiOff className="h-3 w-3" /> Manual mode
            </span>
          )}
        </span>
        <span>{bridge.lastSyncAt ? `Last sync ${formatTime(bridge.lastSyncAt)}` : ''}</span>
      </div>
    </div>
  )

  const ScreenView = () => (
    <div className="relative h-full bg-slate-900 rounded-lg overflow-hidden flex items-center justify-center">
      {screenSharing ? (
        <div className="absolute inset-0 flex flex-col">
          <div className="flex-1 bg-gradient-to-br from-slate-800 to-slate-900 flex items-center justify-center p-6">
            <div className="text-center space-y-3">
              <Monitor className="h-16 w-16 text-slate-600 mx-auto" />
              <p className="text-slate-400 text-sm">Lecturer's screen share (mock preview)</p>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                In production, WebRTC stream from the lecturer or LENORY Classroom Bridge will appear here.
              </p>
              {isLecturer && (
                <div className="flex justify-center gap-2 pt-2">
                  <Button size="sm" variant="secondary" onClick={toggleScreenShare}>
                    Stop sharing
                  </Button>
                </div>
              )}
            </div>
          </div>
          <div className="px-3 py-1.5 bg-slate-950 text-[11px] text-slate-500 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-red-500 live-indicator" />
              Sharing · Entire screen
            </span>
            <span>{formatDuration(duration)}</span>
          </div>
        </div>
      ) : (
        <div className="text-center space-y-3 p-6">
          <Monitor className="h-12 w-12 text-slate-600 mx-auto" />
          <p className="text-slate-400 text-sm">Screen sharing is off</p>
          {isLecturer && (
            <Button size="sm" onClick={toggleScreenShare}>
              <Share2 className="h-4 w-4" /> Start sharing
            </Button>
          )}
        </div>
      )}
    </div>
  )

  const FileExplorer = () => (
    <div className="h-full overflow-auto text-sm">
      {Object.entries(tree).map(([folder, folderFiles]) => (
        <div key={folder} className="mb-1">
          <div className="flex items-center gap-1.5 px-2 py-1 text-slate-500 font-medium">
            <FolderOpen className="h-3.5 w-3.5" />
            {folder}
          </div>
          {folderFiles.map((f) => (
            <button
              key={f.path}
              onClick={() => selectFile(f)}
              className={cn(
                'w-full flex items-center gap-2 px-2 py-1.5 pl-6 rounded text-left hover:bg-slate-100 dark:hover:bg-slate-800',
                currentFile?.path === f.path && 'bg-brand-50 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300'
              )}
            >
              <FileCode className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{f.name}</span>
              {!f.isPublished && isLecturer && (
                <span className="text-[10px] text-amber-500 ml-auto">draft</span>
              )}
            </button>
          ))}
        </div>
      ))}
      {isLecturer && (
        <div className="px-2 pt-3 border-t border-slate-200 dark:border-slate-700 mt-2">
          <p className="text-xs text-slate-500 mb-2">Publish to students</p>
          {files.map((f) => (
            <label key={f.path} className="flex items-center gap-2 py-1 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={f.isPublished}
                onChange={(e) => {
                  classroomService.publishFile(f.path, e.target.checked)
                  setFiles((prev) =>
                    prev.map((x) => (x.path === f.path ? { ...x, isPublished: e.target.checked } : x))
                  )
                }}
                className="rounded"
              />
              {f.name}
            </label>
          ))}
        </div>
      )}
    </div>
  )

  const ChatPanel = () => (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-auto p-3 space-y-3">
        {messages.map((m) => (
          <div
            key={m.id}
            className={cn(
              'text-sm',
              m.isAnnouncement && 'bg-brand-50 dark:bg-brand-900/20 rounded-lg p-2 border border-brand-100 dark:border-brand-800'
            )}
          >
            <div className="flex items-baseline gap-2">
              <span
                className={cn(
                  'font-medium text-xs',
                  m.role === 'lecturer' ? 'text-brand-600' : 'text-slate-600 dark:text-slate-400'
                )}
              >
                {m.userName}
              </span>
              <span className="text-[10px] text-slate-400">{formatTime(m.timestamp)}</span>
            </div>
            <p className="text-slate-800 dark:text-slate-200 mt-0.5">{m.content}</p>
          </div>
        ))}
        <div ref={chatEndRef} />
      </div>
      <div className="p-2 border-t border-slate-200 dark:border-slate-700 flex gap-2">
        <input
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
          placeholder="Ask a question..."
          className="flex-1 h-9 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
        <Button size="icon" onClick={sendMessage}>
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )

  const Participants = () => (
    <div className="p-3 space-y-2 text-sm">
      <div className="flex items-center gap-2 p-2 rounded-lg bg-brand-50 dark:bg-brand-900/20">
        <div className="h-8 w-8 rounded-full bg-brand-600 text-white flex items-center justify-center text-xs font-bold">
          {session?.classroomName?.charAt(0) || 'L'}
        </div>
        <div>
          <p className="font-medium text-sm">Dr. Adeola Okonkwo</p>
          <p className="text-xs text-brand-600">Lecturer · Host</p>
        </div>
      </div>
      {['Chioma Eze', 'Ibrahim Bello', 'Funke Adebayo', 'Tunde Ogunleye'].map((name, i) => (
        <div key={name} className="flex items-center gap-2 p-2">
          <div className="relative">
            <div className="h-8 w-8 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-xs font-medium">
              {name.charAt(0)}
            </div>
            <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900" />
          </div>
          <div>
            <p className="font-medium text-sm">{name}</p>
            <p className="text-xs text-slate-500">Joined {5 + i * 2}m ago</p>
          </div>
        </div>
      ))}
    </div>
  )

  return (
    <div className="fixed inset-0 z-50 bg-slate-100 dark:bg-slate-950 flex flex-col">
      {/* Top bar */}
      <header className="h-12 shrink-0 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between px-3 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Link to={`/classrooms/${id}`}>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <Badge variant="live" className="live-indicator shrink-0">
            LIVE
          </Badge>
          <span className="text-sm font-semibold truncate hidden sm:inline">
            {session?.title || 'Practical Session'}
          </span>
          <span className="text-xs text-slate-500 hidden md:inline">{formatDuration(duration)}</span>
        </div>

        <div className="flex items-center gap-1 sm:gap-2">
          {/* Desktop view mode */}
          <div className="hidden md:flex items-center gap-1 bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5">
            {(['screen', 'code', 'split'] as ViewMode[]).map((m) => (
              <button
                key={m}
                onClick={() => setViewMode(m)}
                className={cn(
                  'px-2.5 py-1 rounded-md text-xs font-medium capitalize',
                  viewMode === m
                    ? 'bg-white dark:bg-slate-700 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                )}
              >
                {m}
              </button>
            ))}
          </div>

          {isLecturer && (
            <>
              <Button
                size="sm"
                variant={screenSharing ? 'danger' : 'secondary'}
                onClick={toggleScreenShare}
                className="hidden sm:flex"
              >
                <Share2 className="h-3.5 w-3.5" />
                {screenSharing ? 'Stop' : 'Share'}
              </Button>
              <Button size="sm" variant="outline" onClick={endSession} className="hidden sm:flex">
                <Square className="h-3.5 w-3.5" /> End
              </Button>
            </>
          )}

          <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => setAiOpen(true)}>
            <Bot className="h-4 w-4" />
          </Button>
        </div>
      </header>

      {/* Main content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Desktop layout */}
        <div className="hidden md:flex flex-1 overflow-hidden">
          {/* File explorer */}
          <aside className="w-52 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden flex flex-col shrink-0">
            <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 uppercase tracking-wide">
              Project
            </div>
            <div className="flex-1 overflow-auto p-1">
              <FileExplorer />
            </div>
            {/* Bridge panel */}
            <div className="border-t border-slate-200 dark:border-slate-800 p-3 space-y-2">
              <p className="text-xs font-semibold text-slate-500">LENORY Bridge</p>
              <div className="flex items-center gap-2 text-xs">
                {bridge.connected ? (
                  <Wifi className="h-3.5 w-3.5 text-emerald-500" />
                ) : (
                  <WifiOff className="h-3.5 w-3.5 text-slate-400" />
                )}
                <span>{bridge.connected ? 'Connected' : 'Disconnected'}</span>
              </div>
              {bridge.connected && (
                <p className="text-[10px] text-slate-400 truncate">{bridge.projectPath}</p>
              )}
              {isLecturer && (
                <Button size="sm" variant="outline" className="w-full text-xs" onClick={toggleBridge}>
                  {bridge.connected ? 'Disconnect' : 'Connect Bridge'}
                </Button>
              )}
            </div>
          </aside>

          {/* Main views */}
          <div className="flex-1 flex overflow-hidden p-2 gap-2">
            {(viewMode === 'screen' || viewMode === 'split') && (
              <div className={cn('overflow-hidden', viewMode === 'split' ? 'w-1/2' : 'w-full')}>
                <ScreenView />
              </div>
            )}
            {(viewMode === 'code' || viewMode === 'split') && (
              <div className={cn('overflow-hidden', viewMode === 'split' ? 'w-1/2' : 'w-full')}>
                <CodeViewer />
              </div>
            )}
          </div>

          {/* Right sidebar */}
          <aside className="w-72 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col shrink-0">
            <div className="flex border-b border-slate-200 dark:border-slate-800">
              <button
                onClick={() => setParticipantsOpen(false)}
                className={cn(
                  'flex-1 py-2 text-xs font-medium flex items-center justify-center gap-1',
                  !participantsOpen && 'border-b-2 border-brand-600 text-brand-600'
                )}
              >
                <MessageSquare className="h-3.5 w-3.5" /> Chat
              </button>
              <button
                onClick={() => setParticipantsOpen(true)}
                className={cn(
                  'flex-1 py-2 text-xs font-medium flex items-center justify-center gap-1',
                  participantsOpen && 'border-b-2 border-brand-600 text-brand-600'
                )}
              >
                <Users className="h-3.5 w-3.5" /> People ({(session?.studentCount || 4) + 1})
              </button>
            </div>
            <div className="flex-1 overflow-hidden">
              {participantsOpen ? <Participants /> : <ChatPanel />}
            </div>
          </aside>
        </div>

        {/* Mobile layout */}
        <div className="flex md:hidden flex-col flex-1 overflow-hidden">
          <div className="flex-1 overflow-hidden p-2">
            {mobileTab === 'screen' && <ScreenView />}
            {mobileTab === 'code' && (
              <div className="h-full flex flex-col gap-2">
                <div className="h-28 overflow-auto bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 p-1 shrink-0">
                  <FileExplorer />
                </div>
                <div className="flex-1 min-h-0">
                  <CodeViewer />
                </div>
              </div>
            )}
            {mobileTab === 'chat' && (
              <div className="h-full bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
                <ChatPanel />
              </div>
            )}
            {mobileTab === 'people' && (
              <div className="h-full bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 overflow-auto">
                <Participants />
              </div>
            )}
          </div>

          {/* Mobile tab bar */}
          <nav className="h-14 shrink-0 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex safe-bottom">
            {(
              [
                { id: 'screen', icon: Monitor, label: 'Screen' },
                { id: 'code', icon: Code2, label: 'Code' },
                { id: 'chat', icon: MessageSquare, label: 'Chat' },
                { id: 'people', icon: Users, label: 'People' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setMobileTab(t.id)}
                className={cn(
                  'flex-1 flex flex-col items-center justify-center gap-0.5 text-[10px]',
                  mobileTab === t.id ? 'text-brand-600' : 'text-slate-500'
                )}
              >
                <t.icon className="h-5 w-5" />
                {t.label}
              </button>
            ))}
          </nav>
        </div>
      </div>

      {/* AI Assistant drawer */}
      {aiOpen && (
        <div className="fixed inset-0 z-[60] flex justify-end">
          <div className="absolute inset-0 bg-black/40" onClick={() => setAiOpen(false)} />
          <div className="relative w-full max-w-md bg-white dark:bg-slate-900 shadow-2xl flex flex-col animate-slide-up">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Bot className="h-5 w-5 text-brand-600" />
                <span className="font-semibold">Classroom AI</span>
                <Badge variant="default" className="text-[10px]">Mock</Badge>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setAiOpen(false)}>
                <X className="h-5 w-5" />
              </Button>
            </div>
            <div className="flex-1 overflow-auto p-4 space-y-3">
              {aiMessages.length === 0 && (
                <p className="text-sm text-slate-500">
                  Ask me to explain the current code, clarify errors, or summarize the lesson. Uses your shared LENORY AI credits in production.
                </p>
              )}
              {aiMessages.map((m) => (
                <div
                  key={m.id}
                  className={cn(
                    'text-sm p-3 rounded-lg',
                    m.role === 'user'
                      ? 'bg-brand-50 dark:bg-brand-900/30 ml-8'
                      : 'bg-slate-100 dark:bg-slate-800 mr-4'
                  )}
                >
                  <p className="whitespace-pre-wrap">{m.content}</p>
                </div>
              ))}
              {aiLoading && (
                <div className="text-sm text-slate-500 animate-pulse">Thinking...</div>
              )}
            </div>
            <div className="p-3 border-t border-slate-200 dark:border-slate-700 flex gap-2">
              <input
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && askAI()}
                placeholder="Ask about the code..."
                className="flex-1 h-10 px-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
              <Button onClick={askAI} loading={aiLoading}>
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

