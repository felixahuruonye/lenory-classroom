import React, { useEffect, useState, useRef } from 'react'
import { useParams, useSearchParams, Link, useNavigate } from 'react-router-dom'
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
import type { PracticalSession, CodeFile, ChatMessage, BridgeStatus, AttendanceRecord } from '../types'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Input, Textarea } from '../components/ui/Input'
import { Modal } from '../components/ui/Modal'
import { cn, formatTime } from '../lib/utils'
import { useToast } from '../components/ui/Toast'

type ViewMode = 'screen' | 'code' | 'split'
type MobileTab = 'screen' | 'code' | 'chat' | 'people'

export function LiveClassroomPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const sessionId = searchParams.get('session') || ''
  const { user } = useAuth()
  const { toast } = useToast()

  const [session, setSession] = useState<PracticalSession | null>(null)
  const [memberRole, setMemberRole] = useState<string | null>(null)
  const [files, setFiles] = useState<CodeFile[]>([])
  const [currentFile, setCurrentFile] = useState<CodeFile | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([])
  const [bridge, setBridge] = useState<BridgeStatus>({ connected: false })
  const [screenSharing] = useState(false)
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
  const [fileModalOpen, setFileModalOpen] = useState(false)
  const [draftFileName, setDraftFileName] = useState('')
  const [draftFileContent, setDraftFileContent] = useState('')
  const [savingFile, setSavingFile] = useState(false)
  const chatEndRef = useRef<HTMLDivElement>(null)

  const isLecturer = memberRole === 'owner' || memberRole === 'co-lecturer'

  useEffect(() => {
    if (!sessionId) return
    let mounted = true
    async function load() {
      try {
        const [s, membership, codeState, msg, b] = await Promise.all([
          classroomService.getSession(sessionId),
          id ? classroomService.getMembership(id).catch(() => null) : Promise.resolve(null),
          classroomService.getSessionCodeState(sessionId).catch(() => ({ files: [] as CodeFile[], currentFile: null })),
          classroomService.getChat(sessionId).catch(() => [] as ChatMessage[]),
          classroomService.getBridgeStatus(sessionId).catch(() => ({ connected: false })),
        ])
        if (!mounted) return
        setSession(s)
        setMemberRole(membership?.role ?? null)
        setFiles(codeState.files)
        const active =
          (codeState.currentFile && codeState.files.find((x) => x.path === codeState.currentFile)) ||
          codeState.files[0] ||
          null
        setCurrentFile(active)
        setMessages(msg)
        setBridge(b)
        await classroomService.joinSession(sessionId).catch(() => {})
        const att = await classroomService.getAttendance(sessionId).catch(() => [] as AttendanceRecord[])
        if (mounted) setAttendance(att)
      } catch (err: any) {
        if (mounted) toast(err?.message || 'Unable to load live session', 'error')
      }
    }
    load()
    return () => {
      mounted = false
    }
  }, [id, sessionId, toast])

  useEffect(() => {
    if (!sessionId) return
    let active = true
    const iv = setInterval(async () => {
      try {
        const [s, codeState, msg, att] = await Promise.all([
          classroomService.getSession(sessionId).catch(() => null),
          classroomService.getSessionCodeState(sessionId).catch(() => null),
          classroomService.getChat(sessionId).catch(() => null),
          classroomService.getAttendance(sessionId).catch(() => null),
        ])
        if (!active) return
        if (id && !isLecturer) {
          classroomService.getMembership(id).catch((err: any) => {
            if (active && (err?.status === 403 || err?.status === 404)) {
              toast('You were removed from this classroom for this session.', 'error')
              navigate('/classrooms', { replace: true })
            }
          })
        }
        if (s) setSession(s)
        if (msg) setMessages(msg)
        if (att) setAttendance(att)
        if (codeState) {
          setFiles(codeState.files)
          setCurrentFile((prev) => {
            if (!isLecturer && followLecturer && codeState.currentFile) {
              return codeState.files.find((x) => x.path === codeState.currentFile) || prev
            }
            if (prev) {
              return codeState.files.find((x) => x.path === prev.path) || codeState.files[0] || null
            }
            return (
              (codeState.currentFile && codeState.files.find((x) => x.path === codeState.currentFile)) ||
              codeState.files[0] ||
              null
            )
          })
        }
      } catch {
        // Ignore transient polling failures
      }
    }, 4500)
    return () => {
      active = false
      clearInterval(iv)
    }
  }, [id, sessionId, isLecturer, followLecturer, navigate, toast])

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

  const selectFile = async (file: CodeFile) => {
    setCurrentFile(file)
    if (!sessionId) return
    try {
      await classroomService.setCurrentCodeFile(sessionId, file.path)
      if (isLecturer) {
        toast(`Now teaching: ${file.name}`, 'info')
      }
    } catch (err: any) {
      toast(err?.message || 'Unable to sync active file', 'error')
    }
  }

  const sendMessage = async () => {
    if (!chatInput.trim() || !user || !sessionId) return
    try {
      const msg = await classroomService.sendChatMessage({
        sessionId,
        content: chatInput.trim(),
      })
      setMessages((m) => [...m, msg])
      setChatInput('')
    } catch (err: any) {
      toast(err?.message || 'Failed to send message', 'error')
    }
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
    try {
      const res = await aiService.ask(q, {
        code: currentFile?.content,
        fileName: currentFile?.name,
      })
      setAiMessages((m) => [...m, res])
    } catch (err: any) {
      toast(err?.message || 'Classroom AI request failed', 'error')
    } finally {
      setAiLoading(false)
    }
  }

  const copyCode = () => {
    if (!currentFile) return
    navigator.clipboard?.writeText(currentFile.content)
    setCopied(true)
    toast('Code copied', 'success')
    setTimeout(() => setCopied(false), 2000)
  }

  const toggleScreenShare = () => {
    toast('WebRTC screen sharing is not enabled yet', 'info')
  }

  const toggleBridge = () => {
    toast('LENORY Classroom Bridge connection is not active yet', 'info')
  }

  const endSession = async () => {
    if (!session) return
    try {
      await classroomService.endSession(session.id)
      toast('Session ended', 'success')
      navigate(`/classrooms/${id}`)
    } catch (err: any) {
      toast(err?.message || 'Failed to end session', 'error')
    }
  }

  const handleSaveCodeFile = async () => {
    if (!sessionId || !draftFileName.trim()) {
      toast('Enter a file name (e.g. Main.java)', 'error')
      return
    }
    const cleanPath = draftFileName.trim().replace(/^\/+/, '')
    const name = cleanPath.split('/').pop() || cleanPath
    const ext = name.split('.').pop()?.toLowerCase() || ''
    const langMap: Record<string, string> = {
      java: 'java',
      py: 'python',
      js: 'javascript',
      ts: 'typescript',
      tsx: 'typescript',
      html: 'html',
      css: 'css',
      sql: 'sql',
    }
    setSavingFile(true)
    try {
      const saved = await classroomService.saveCodeFile(sessionId, {
        path: cleanPath,
        name,
        language: langMap[ext] || 'plaintext',
        content: draftFileContent,
        isPublished: true,
      })
      await classroomService.setCurrentCodeFile(sessionId, saved.path)
      setFiles((prev) => {
        const exists = prev.some((x) => x.path === saved.path)
        return exists ? prev.map((x) => (x.path === saved.path ? saved : x)) : [saved, ...prev]
      })
      setCurrentFile(saved)
      setFileModalOpen(false)
      setDraftFileName('')
      setDraftFileContent('')
      toast(`Saved & published ${saved.name}`, 'success')
    } catch (err: any) {
      toast(err?.message || 'Failed to save code file', 'error')
    } finally {
      setSavingFile(false)
    }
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
              <p className="text-slate-400 text-sm">Waiting for live WebRTC stream</p>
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
        <div className="px-2 pt-3 border-t border-slate-200 dark:border-slate-700 mt-2 space-y-2">
          <Button
            size="sm"
            variant="outline"
            className="w-full text-xs"
            onClick={() => {
              setDraftFileName(currentFile?.path || 'Main.java')
              setDraftFileContent(currentFile?.content || '')
              setFileModalOpen(true)
            }}
          >
            + Add / Edit File
          </Button>
          {files.length > 0 && (
            <div>
              <p className="text-xs text-slate-500 mb-2">Publish to students</p>
              {files.map((f) => (
                <label key={f.path} className="flex items-center gap-2 py-1 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={f.isPublished}
                    onChange={async (e) => {
                      const checked = e.target.checked
                      try {
                        const updated = await classroomService.publishFile(sessionId, f, checked)
                        setFiles((prev) =>
                          prev.map((x) => (x.path === f.path ? updated : x))
                        )
                      } catch (err: any) {
                        toast(err?.message || 'Unable to update file visibility', 'error')
                      }
                    }}
                    className="rounded"
                  />
                  {f.name}
                </label>
              ))}
            </div>
          )}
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
      {attendance.length > 0 ? (
        attendance.map((a) => {
          const isMe = a.userId === user?.id
          return (
            <div
              key={a.id}
              className={cn(
                'flex items-center gap-2 p-2 rounded-lg',
                isMe ? 'bg-brand-50 dark:bg-brand-900/20' : 'bg-slate-50 dark:bg-slate-800/40'
              )}
            >
              <div className="h-8 w-8 rounded-full bg-brand-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
                {a.userName?.charAt(0) || 'U'}
              </div>
              <div className="min-w-0">
                <p className="font-medium text-sm truncate">{a.userName}</p>
                <p className="text-xs text-brand-600 capitalize">
                  {isMe ? `${isLecturer ? 'Lecturer' : 'Student'} · You` : 'Participant'}
                </p>
              </div>
            </div>
          )
        })
      ) : user ? (
        <div className="flex items-center gap-2 p-2 rounded-lg bg-brand-50 dark:bg-brand-900/20">
          <div className="h-8 w-8 rounded-full bg-brand-600 text-white flex items-center justify-center text-xs font-bold">
            {user.fullName?.charAt(0) || 'U'}
          </div>
          <div>
            <p className="font-medium text-sm">{user.fullName}</p>
            <p className="text-xs text-brand-600 capitalize">{isLecturer ? 'Lecturer · You' : 'Student · You'}</p>
          </div>
        </div>
      ) : (
        <p className="text-xs text-slate-500 p-2">No participant data available.</p>
      )}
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
              <Link to={`/classrooms/${id}?tab=students`}>
                <Button size="sm" variant="outline" title="Manage Students & Tabs">
                  <Settings2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Manage Class</span>
                </Button>
              </Link>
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
                <Users className="h-3.5 w-3.5" /> People ({attendance.length || session?.studentCount || 1})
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

      {/* Add / Edit live code file modal (lecturer) */}
      <Modal
        open={fileModalOpen}
        onClose={() => setFileModalOpen(false)}
        title="Add or Update Session File"
      >
        <div className="space-y-4">
          <Input
            label="File path"
            placeholder="e.g. src/Main.java"
            value={draftFileName}
            onChange={(e) => setDraftFileName(e.target.value)}
          />
          <Textarea
            label="Code"
            rows={10}
            className="font-mono text-xs"
            placeholder="Paste or write code to share with students..."
            value={draftFileContent}
            onChange={(e) => setDraftFileContent(e.target.value)}
          />
          <Button className="w-full" onClick={handleSaveCodeFile} loading={savingFile}>
            Save & Publish File
          </Button>
        </div>
      </Modal>
    </div>
  )
}

