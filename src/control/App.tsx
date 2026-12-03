import { useEffect, useState } from 'react'
import { ExternalLink, FolderOpen, LogOut, Monitor, MonitorPlay, Settings as Cog, X } from 'lucide-react'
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

  useShortcuts(view === 'workspace')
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
      <header className="flex items-center gap-4 px-1">
        <span className="text-lg font-semibold tracking-tight">Hub Screen</span>
        <span className="text-sm text-white/45">Projeto: </span>
        <input className="-ml-3 w-72 rounded bg-transparent px-1 text-sm font-semibold outline-none focus:bg-panel"
          value={projectName} onChange={(e) => useHub.getState().setProjectName(e.target.value)} />
        <div className="ml-auto flex items-center gap-2">
          <button className="btn" onClick={() => setView('projects')}><FolderOpen size={14} /> Projetos</button>
          <button className="btn" onClick={() => setView('screens')}><Monitor size={14} /> Detectar telas</button>
          <button className={`btn ${outputsOpen ? 'btn-primary' : ''}`} onClick={toggleOutputs}>
            {isElectron ? <MonitorPlay size={14} /> : <ExternalLink size={14} />}
            {isElectron ? (outputsOpen ? 'Fechar saídas' : 'Projetar saídas') : 'Abrir saídas'}
          </button>
          <button className="btn" onClick={() => setSettings(true)}><Cog size={14} /> Configurações</button>
          <button className={`btn btn-danger ${globalBlackout ? 'on' : ''}`} onClick={() => useHub.getState().setGlobalBlackout(!globalBlackout)}>
            <X size={14} /> Tela preta geral
          </button>
          <button className="btn" title={`Sair (${user.name})`} onClick={handleLogout}><LogOut size={14} /></button>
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
