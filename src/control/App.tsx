import { useEffect, useState } from 'react'
import { ExternalLink, FolderKanban, LogOut, MonitorCheck, MonitorOff, MonitorPlay, Pencil, SlidersHorizontal } from 'lucide-react'
import { useHub, initControl, isElectron } from '@/store/hub'
import { Library } from './Library'
import { ScreenMap } from './ScreenMap'
import { Rundown } from './Rundown'
import { Transport } from './Transport'
import { Settings } from './Settings'
import { Welcome } from './Welcome'
import { Login, type UserSession } from './Login'
import { Projects, type ProjectEntry } from './Projects'

const PROJECTS_KEY = 'hub-slide-projects-v1'
const DEFAULT_PROJECTS: ProjectEntry[] = [
  { id: 'proj-formatura', name: 'Formatura de Engenharia', template: 'Formatura', updatedAt: 'Recente' }
]

function loadProjects(): ProjectEntry[] {
  try {
    const raw = localStorage.getItem(PROJECTS_KEY)
    if (raw) return JSON.parse(raw) as ProjectEntry[]
  } catch { /* ignore */ }
  return DEFAULT_PROJECTS
}

function useShortcuts(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return
    const h = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName)) return
      const s = useHub.getState()
      const sid = s.controlledScreenId
      if (/^[1-9]$/.test(e.key)) {
        const sc = s.screens[Number(e.key) - 1]
        if (sc) s.select(sc.id)
      } else if (e.key === ' ') { e.preventDefault(); s.togglePlay(sid) }
      else if (e.key === 'ArrowRight') s.step(sid, 1)
      else if (e.key === 'ArrowLeft') s.step(sid, -1)
      else if (e.key === 'ArrowDown') s.nextRundown()
      else if (e.key === 'ArrowUp') s.prevRundown()
      else if (e.key.toLowerCase() === 'r') {
        const mid = s.live[sid]?.mediaId
        if (mid) s.toggleLoop(mid)
      }
      else if (e.key.toLowerCase() === 'b') e.shiftKey ? s.setGlobalBlackout(!s.globalBlackout) : s.toggleBlackout(sid)
      else if (e.key === 'Escape') s.clear(e.shiftKey ? { type: 'all' } : { type: 'screen', screenId: sid })
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [enabled])
}

type View = 'login' | 'projects' | 'workspace' | 'screens'

export function App() {
  const projectName = useHub((s) => s.projectName)
  const globalBlackout = useHub((s) => s.globalBlackout)
  const outputsOpen = useHub((s) => s.outputsOpen)
  const [view, setView] = useState<View>('login')
  const [user, setUser] = useState<UserSession | null>(null)
  const [projects, setProjects] = useState<ProjectEntry[]>(loadProjects)
  const [settings, setSettings] = useState(false)

  useShortcuts(view === 'workspace' && !settings)
  useEffect(() => initControl(), [])

  const saveProjects = (next: ProjectEntry[]) => {
    setProjects(next)
    try { localStorage.setItem(PROJECTS_KEY, JSON.stringify(next)) } catch { /* ignore */ }
  }

  const handleLogin = (u: UserSession) => {
    setUser(u)
    setView('projects')
  }

  const handleLogout = () => {
    setUser(null)
    setSettings(false)
    setView('login')
  }

  const handleCreateProject = (name: string, template: string) => {
    const entry: ProjectEntry = {
      id: `proj-${Math.random().toString(36).slice(2, 8)}`,
      name,
      template,
      updatedAt: 'Agora'
    }
    saveProjects([entry, ...projects])
    useHub.getState().setProjectName(name)
    setView('workspace')
  }

  const handleOpenProject = (p: ProjectEntry) => {
    useHub.getState().setProjectName(p.name)
    setView('workspace')
  }

  const handleDeleteProject = (id: string) => {
    saveProjects(projects.filter((p) => p.id !== id))
  }

  if (view === 'login' || !user) {
    return <Login onLogin={handleLogin} />
  }

  if (view === 'projects') {
    return (
      <Projects
        user={user}
        projects={projects}
        onCreate={handleCreateProject}
        onOpen={handleOpenProject}
        onDelete={handleDeleteProject}
        onLogout={handleLogout}
      />
    )
  }

  if (view === 'screens') {
    return <Welcome onContinue={() => setView('workspace')} />
  }

  const toggleOutputs = () => useHub.getState().setOutputsOpen(!outputsOpen)

  return (
    <div className="flex h-full flex-col gap-3 p-3">
      <header className="flex items-center gap-3 px-1">
        <img src="./logo.png" alt="" className="h-7 w-7 rounded-md object-cover" />
        <span className="text-base font-semibold tracking-tight">Hub Screen</span>
        <span className="h-5 w-px bg-line2" aria-hidden />
        <label className="group flex min-w-0 items-center gap-2 rounded-lg px-2 py-1 transition-colors focus-within:bg-panel hover:bg-panel">
          <span className="text-sm text-muted">Projeto</span>
          <input
            className="w-64 min-w-0 bg-transparent text-sm font-semibold outline-none"
            aria-label="Nome do projeto"
            maxLength={120}
            value={projectName}
            onChange={(e) => useHub.getState().setProjectName(e.target.value)}
          />
          <Pencil size={13} className="reveal shrink-0 text-subtle" aria-hidden />
        </label>

        <div className="ml-auto flex items-center gap-2">
          <button className="btn btn-ghost" onClick={() => setView('projects')}><FolderKanban size={15} strokeWidth={1.75} /> Projetos</button>
          <button className="btn btn-ghost" onClick={() => setView('screens')}><MonitorCheck size={15} strokeWidth={1.75} /> Detectar telas</button>
          <button className="btn btn-ghost" onClick={() => setSettings(true)}><SlidersHorizontal size={15} strokeWidth={1.75} /> Configurações</button>
          <span className="mx-1 h-5 w-px bg-line2" aria-hidden />
          <button className={`btn ${outputsOpen ? 'btn-primary' : ''}`} onClick={toggleOutputs} aria-pressed={outputsOpen}>
            {outputsOpen && <span className="h-2 w-2 rounded-full bg-live" aria-hidden />}
            {!outputsOpen && (isElectron ? <MonitorPlay size={15} strokeWidth={1.75} /> : <ExternalLink size={15} strokeWidth={1.75} />)}
            {isElectron ? (outputsOpen ? 'Fechar saídas' : 'Projetar saídas') : 'Abrir saídas'}
          </button>
          <button
            className={`btn btn-danger ${globalBlackout ? 'on' : ''}`}
            aria-pressed={globalBlackout}
            title="Tela preta em todas as saídas (Shift+B)"
            onClick={() => useHub.getState().setGlobalBlackout(!globalBlackout)}
          >
            <MonitorOff size={15} strokeWidth={1.75} /> {globalBlackout ? 'Tela preta ativa' : 'Tela preta geral'}
          </button>
          <button className="btn btn-ghost btn-icon" title={`Sair (${user.name})`} aria-label={`Sair (${user.name})`} onClick={handleLogout}><LogOut size={15} strokeWidth={1.75} /></button>
        </div>
      </header>

      <main className="grid min-h-0 flex-1 gap-3" style={{ gridTemplateColumns: '340px minmax(0,1fr) 360px' }}>
        <Library />
        <ScreenMap />
        <Rundown />
      </main>

      <Transport />
      {settings && <Settings onClose={() => setSettings(false)} />}
    </div>
  )
}
