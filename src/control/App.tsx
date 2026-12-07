import { useEffect, useState } from 'react'
import { Check, ExternalLink, FolderKanban, MonitorCheck, MonitorOff, MonitorPlay, SlidersHorizontal } from 'lucide-react'
import { LIMITS } from '@/shared/engine'
import { useHub, initControl, isElectron } from '@/store/hub'
import { Library } from './Library'
import { ScreenMap } from './ScreenMap'
import { Rundown } from './Rundown'
import { Transport } from './Transport'
import { Settings } from './Settings'
import { Welcome } from './Welcome'
import { Setup, type OperatorProfile } from './Setup'
import { Projects, type ProjectEntry } from './Projects'
import { WindowBar } from '@/components/WindowControls'

const OPERATOR_KEY = 'hub-screen-operator-v1'
const PROJECTS_KEY = 'hub-slide-projects-v1'
const LAST_PROJECT_KEY = 'hub-screen-last-project-v1'

function loadOperator(): OperatorProfile | null {
  try {
    const raw = localStorage.getItem(OPERATOR_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<OperatorProfile>
      if (parsed.name && parsed.projectsDir) return { name: parsed.name, projectsDir: parsed.projectsDir }
    }
  } catch { /* ignore */ }
  return null
}

function loadProjects(): ProjectEntry[] {
  try {
    const raw = localStorage.getItem(PROJECTS_KEY)
    if (raw) return JSON.parse(raw) as ProjectEntry[]
  } catch { /* ignore */ }
  return []
}

function loadLastProject(list: ProjectEntry[]): ProjectEntry | null {
  if (list.length === 0) return null
  try {
    const id = localStorage.getItem(LAST_PROJECT_KEY)
    if (id) {
      const found = list.find((p) => p.id === id)
      if (found) return found
    }
  } catch { /* ignore */ }
  return list[0]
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
      else if (e.key.toLowerCase() === 'm') s.toggleAudio(sid)
      else if (e.key.toLowerCase() === 'b') e.shiftKey ? s.setGlobalBlackout(!s.globalBlackout) : s.toggleBlackout(sid)
      else if (e.key === 'Escape') s.clear(e.shiftKey ? { type: 'all' } : { type: 'screen', screenId: sid })
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [enabled])
}

type View = 'setup' | 'projects' | 'workspace' | 'screens'

export function App() {
  const projectName = useHub((s) => s.projectName)
  const globalBlackout = useHub((s) => s.globalBlackout)
  const outputsOpen = useHub((s) => s.outputsOpen)
  const [operator, setOperator] = useState<OperatorProfile | null>(loadOperator)
  const [projects, setProjects] = useState<ProjectEntry[]>(loadProjects)
  const [view, setView] = useState<View>(() => {
    const op = loadOperator()
    if (!op) return 'setup'
    const list = loadProjects()
    return loadLastProject(list) ? 'workspace' : 'projects'
  })
  const [settings, setSettings] = useState(false)
  const [draftProjectName, setDraftProjectName] = useState(projectName)

  useEffect(() => { setDraftProjectName(projectName) }, [projectName])

  useShortcuts(view === 'workspace' && !settings)
  useEffect(() => {
    const cleanup = initControl()
    const last = loadLastProject(loadProjects())
    if (last) useHub.getState().setProjectName(last.name)
    return cleanup
  }, [])

  const saveProjects = (next: ProjectEntry[]) => {
    setProjects(next)
    try { localStorage.setItem(PROJECTS_KEY, JSON.stringify(next)) } catch { /* ignore */ }
  }

  const rememberLastProject = (id: string | null) => {
    try {
      if (id) localStorage.setItem(LAST_PROJECT_KEY, id)
      else localStorage.removeItem(LAST_PROJECT_KEY)
    } catch { /* ignore */ }
  }

  const handleSaveOperator = (profile: OperatorProfile) => {
    setOperator(profile)
    try { localStorage.setItem(OPERATOR_KEY, JSON.stringify(profile)) } catch { /* ignore */ }
    setView(loadLastProject(projects) ? 'workspace' : 'projects')
  }

  const handleCreateProject = (name: string, template: string) => {
    const entry: ProjectEntry = {
      id: `proj-${Math.random().toString(36).slice(2, 8)}`,
      name,
      template,
      updatedAt: 'Agora'
    }
    saveProjects([entry, ...projects])
    rememberLastProject(entry.id)
    useHub.getState().setProjectName(name)
    useHub.getState().clearRundown()
    useHub.getState().clear({ type: 'all' })
    setView('workspace')
  }

  const handleOpenProject = (p: ProjectEntry) => {
    rememberLastProject(p.id)
    useHub.getState().setProjectName(p.name)
    setView('workspace')
  }

  const handleSaveProjectList = (next: ProjectEntry[]) => {
    saveProjects(next)
    try {
      const lastId = localStorage.getItem(LAST_PROJECT_KEY)
      if (lastId && !next.some((p) => p.id === lastId)) {
        rememberLastProject(next[0]?.id ?? null)
      }
    } catch { /* ignore */ }
  }

  const commitProjectName = () => {
    const clean = draftProjectName.trim().slice(0, LIMITS.projectName)
    if (!clean) { setDraftProjectName(projectName); return }
    if (clean !== projectName) {
      useHub.getState().setProjectName(clean)
      try {
        const lastId = localStorage.getItem(LAST_PROJECT_KEY)
        if (lastId) saveProjects(projects.map((p) => (p.id === lastId ? { ...p, name: clean, updatedAt: 'Agora' } : p)))
      } catch { /* ignore */ }
    }
  }

  const renderContent = () => {
    if (view === 'setup' || !operator) {
      return (
        <Setup
          initial={operator}
          onSave={handleSaveOperator}
          onCancel={operator ? () => setView('projects') : undefined}
        />
      )
    }

    if (view === 'projects') {
      return (
        <Projects
          operator={operator}
          projects={projects}
          canReturn={projects.length > 0}
          onCreate={handleCreateProject}
          onOpen={handleOpenProject}
          onSaveList={handleSaveProjectList}
          onCancel={() => setView('workspace')}
          onEditOperator={() => setView('setup')}
        />
      )
    }

    if (view === 'screens') {
      return <Welcome onContinue={() => setView('workspace')} />
    }

    const toggleOutputs = () => useHub.getState().setOutputsOpen(!outputsOpen)

    return (
      <div className="flex min-h-0 flex-1 flex-col gap-3 p-3">
        <header className="flex items-center gap-3 px-1">
          <div className="flex min-w-0 items-center gap-1.5 rounded-lg px-2 py-1 transition-colors focus-within:bg-panel hover:bg-panel">
            <span className="text-sm text-muted">Projeto:</span>
            <input
              className="w-64 min-w-0 bg-transparent text-sm font-semibold outline-none"
              aria-label="Nome do projeto"
              maxLength={LIMITS.projectName}
              value={draftProjectName}
              onChange={(e) => setDraftProjectName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') { commitProjectName(); e.currentTarget.blur() }
                if (e.key === 'Escape') { setDraftProjectName(projectName); e.currentTarget.blur() }
              }}
            />
            {draftProjectName.trim() !== projectName && (
              <button
                type="button"
                className="btn btn-primary !px-2 !py-0.5 text-xs"
                title="Salvar nome do projeto (Enter)"
                onClick={commitProjectName}
              >
                <Check size={12} strokeWidth={2} /> Salvar
              </button>
            )}
          </div>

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

  return (
    <div className="flex h-full flex-col">
      <WindowBar />
      <div className="flex min-h-0 flex-1 flex-col">
        {renderContent()}
      </div>
    </div>
  )
}
