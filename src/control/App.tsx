import { useEffect, useState } from 'react'
import { Check, ExternalLink, FolderKanban, MonitorCheck, MonitorOff, MonitorPlay, PanelLeftOpen, PanelRightOpen, SlidersHorizontal } from 'lucide-react'
import { ALL_SCREENS_ID, LIMITS } from '@/shared/engine'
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
const LIBRARY_OPEN_KEY = 'hub-screen-library-open-v1'
const RUNDOWN_OPEN_KEY = 'hub-screen-rundown-open-v1'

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

function nextScreenByDirection(
  screens: { id: string }[],
  currentId: string,
  dir: 'w' | 'a' | 's' | 'd'
): string | null {
  if (screens.length < 2) return null
  const idx = Math.max(0, screens.findIndex((x) => x.id === currentId))
  if (dir === 'a') return screens[(idx - 1 + screens.length) % screens.length].id
  if (dir === 'd') return screens[(idx + 1) % screens.length].id

  const cards = Array.from(document.querySelectorAll<HTMLElement>('[data-screen-card]'))
  const rects = cards.map((el) => ({ id: el.dataset.screenCard || '', r: el.getBoundingClientRect() }))
  const cur = rects.find((x) => x.id === currentId)
  if (!cur) return screens[(idx + (dir === 's' ? 1 : -1) + screens.length) % screens.length].id

  const cx = cur.r.left + cur.r.width / 2
  const cy = cur.r.top + cur.r.height / 2
  const candidates = rects.filter((x) => {
    if (x.id === currentId) return false
    const y = x.r.top + x.r.height / 2
    return dir === 'w' ? y < cy - 20 : y > cy + 20
  })
  if (!candidates.length) {
    return screens[(idx + (dir === 's' ? 1 : -1) + screens.length) % screens.length].id
  }
  candidates.sort((p, q) => {
    const dp = Math.abs(p.r.top + p.r.height / 2 - cy) * 2 + Math.abs(p.r.left + p.r.width / 2 - cx)
    const dq = Math.abs(q.r.top + q.r.height / 2 - cy) * 2 + Math.abs(q.r.left + q.r.width / 2 - cx)
    return dp - dq
  })
  return candidates[0].id
}

function useShortcuts(enabled: boolean, onToggleLibrary: () => void) {
  useEffect(() => {
    if (!enabled) return
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault()
        onToggleLibrary()
        return
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const t = e.target as HTMLElement
      const isTextInput =
        t.tagName === 'TEXTAREA' ||
        t.tagName === 'SELECT' ||
        t.isContentEditable ||
        (t.tagName === 'INPUT' && !['range', 'checkbox', 'radio', 'button'].includes((t as HTMLInputElement).type))
      if (isTextInput) return
      const s = useHub.getState()
      const sid = s.controlledScreenId
      const key = e.key.toLowerCase()
      if (e.key === '0') {
        s.select(ALL_SCREENS_ID)
      } else if (/^[1-9]$/.test(e.key)) {
        const sc = s.screens[Number(e.key) - 1]
        if (sc) s.select(sc.id)
      } else if (key === 'w' || key === 'a' || key === 's' || key === 'd') {
        const nextId = nextScreenByDirection(s.screens, sid, key)
        if (nextId) s.select(nextId)
      } else if (e.key === ' ') { e.preventDefault(); s.togglePlay(sid) }
      else if (e.key === 'ArrowRight') s.step(sid, 1)
      else if (e.key === 'ArrowLeft') s.step(sid, -1)
      else if (e.key === 'ArrowDown') s.nextRundown()
      else if (e.key === 'ArrowUp') s.prevRundown()
      else if (key === 'r') {
        if (sid === ALL_SCREENS_ID) {
          const seen = new Set<string>()
          for (const sc of s.screens) {
            if (!sc.enabled || sc.role !== 'projection') continue
            const mid = s.live[sc.id]?.mediaId
            if (mid && !seen.has(mid)) { seen.add(mid); s.toggleLoop(mid) }
          }
        } else {
          const mid = s.live[sid]?.mediaId
          if (mid) s.toggleLoop(mid)
        }
      }
      else if (key === 'm') s.toggleAudio(sid)
      else if (key === 'b') e.shiftKey ? s.setGlobalBlackout(!s.globalBlackout) : s.toggleBlackout(sid)
      else if (e.key === 'Escape') s.clear(e.shiftKey || sid === ALL_SCREENS_ID ? { type: 'all' } : { type: 'screen', screenId: sid })
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [enabled, onToggleLibrary])
}

type View = 'setup' | 'projects' | 'workspace' | 'screens'

export function App() {
  const projectName = useHub((s) => s.projectName)
  const globalBlackout = useHub((s) => s.globalBlackout)
  const outputsOpen = useHub((s) => s.outputsOpen)
  const [operator, setOperator] = useState<OperatorProfile | null>(loadOperator)
  const [projects, setProjects] = useState<ProjectEntry[]>(loadProjects)
  const [activeProjectId, setActiveProjectId] = useState<string | null>(() => loadLastProject(loadProjects())?.id ?? null)
  const [view, setView] = useState<View>(() => {
    const op = loadOperator()
    if (!op) return 'setup'
    const list = loadProjects()
    return loadLastProject(list) ? 'workspace' : 'projects'
  })
  const [settings, setSettings] = useState(false)
  const [libraryOpen, setLibraryOpen] = useState<boolean>(() => {
    try { return localStorage.getItem(LIBRARY_OPEN_KEY) !== '0' } catch { return true }
  })
  const [rundownOpen, setRundownOpen] = useState<boolean>(() => {
    try { return localStorage.getItem(RUNDOWN_OPEN_KEY) !== '0' } catch { return true }
  })
  const [draftProjectName, setDraftProjectName] = useState(projectName)

  const toggleLibrary = () => {
    setLibraryOpen((prev) => {
      const next = !prev
      try { localStorage.setItem(LIBRARY_OPEN_KEY, next ? '1' : '0') } catch { /* ignore */ }
      return next
    })
  }

  const toggleRundown = () => {
    setRundownOpen((prev) => {
      const next = !prev
      try { localStorage.setItem(RUNDOWN_OPEN_KEY, next ? '1' : '0') } catch { /* ignore */ }
      return next
    })
  }

  useEffect(() => { setDraftProjectName(projectName) }, [projectName])

  useShortcuts(view === 'workspace' && !settings, toggleLibrary)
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
    setView(activeProjectId && projects.some((p) => p.id === activeProjectId) ? 'workspace' : 'projects')
  }

  const handleCreateProject = (name: string, template: string, baseProjects?: ProjectEntry[]) => {
    const entry: ProjectEntry = {
      id: `proj-${Math.random().toString(36).slice(2, 8)}`,
      name,
      template,
      updatedAt: 'Agora'
    }
    saveProjects([entry, ...(baseProjects ?? projects)])
    setActiveProjectId(entry.id)
    rememberLastProject(entry.id)
    useHub.getState().setProjectName(name)
    useHub.getState().clearRundown()
    useHub.getState().clear({ type: 'all' })
    setView('workspace')
  }

  const handleOpenProject = (p: ProjectEntry) => {
    setActiveProjectId(p.id)
    rememberLastProject(p.id)
    useHub.getState().setProjectName(p.name)
    setView('workspace')
  }

  const handleSaveProjectList = (next: ProjectEntry[]) => {
    saveProjects(next)
    if (activeProjectId && !next.some((p) => p.id === activeProjectId)) {
      setActiveProjectId(null)
      rememberLastProject(null)
      useHub.getState().setProjectName('')
      useHub.getState().clearRundown()
      useHub.getState().clear({ type: 'all' })
    }
  }

  const syncCurrentProjectName = (clean: string) => {
    if (activeProjectId) saveProjects(projects.map((p) => (p.id === activeProjectId ? { ...p, name: clean, updatedAt: 'Agora' } : p)))
  }

  const commitProjectName = () => {
    const clean = draftProjectName.trim().slice(0, LIMITS.projectName)
    if (!clean) { setDraftProjectName(projectName); return }
    if (clean !== projectName) {
      useHub.getState().setProjectName(clean)
      syncCurrentProjectName(clean)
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
      const canReturn = !!activeProjectId && projects.some((p) => p.id === activeProjectId)
      return (
        <Projects
          operator={operator}
          projects={projects}
          activeProjectId={activeProjectId}
          canReturn={canReturn}
          onCreate={handleCreateProject}
          onOpen={handleOpenProject}
          onSaveList={handleSaveProjectList}
          onCancel={() => setView('workspace')}
          onEditOperator={() => setView('setup')}
        />
      )
    }

    if (view === 'screens') {
      return <Welcome onContinue={() => setView('workspace')} onProjectRenamed={syncCurrentProjectName} />
    }

    const toggleOutputs = () => useHub.getState().setOutputsOpen(!outputsOpen)

    const leftCol = libraryOpen ? 'clamp(250px, 21vw, 330px)' : '44px'
    const rightCol = rundownOpen ? 'clamp(260px, 22vw, 350px)' : '44px'

    return (
      <div className="flex min-h-0 flex-1 flex-col gap-2.5 p-2.5 xl:gap-3 xl:p-3">
        <header className="flex flex-wrap items-center gap-2 px-1 xl:gap-3">
          <div className="flex min-w-0 items-center gap-1.5 rounded-lg px-2 py-1 transition-colors focus-within:bg-panel hover:bg-panel">
            <span className="text-sm text-muted">Projeto:</span>
            <input
              className="w-36 min-w-0 bg-transparent text-sm font-semibold outline-none sm:w-44 lg:w-52 xl:w-64"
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

          <div className="ml-auto flex flex-wrap items-center gap-1.5 xl:gap-2">
            <button className="btn btn-ghost !px-2.5 xl:!px-3" onClick={() => setView('projects')}><FolderKanban size={15} strokeWidth={1.75} /> Projetos</button>
            <button className="btn btn-ghost !px-2.5 xl:!px-3" onClick={() => setView('screens')}><MonitorCheck size={15} strokeWidth={1.75} /> Detectar telas</button>
            <button className="btn btn-ghost !px-2.5 xl:!px-3" onClick={() => setSettings(true)}><SlidersHorizontal size={15} strokeWidth={1.75} /> Configurações</button>
            <span className="mx-0.5 hidden h-5 w-px bg-line2 lg:block xl:mx-1" aria-hidden />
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

        <main
          className="grid min-h-0 flex-1 gap-2.5 xl:gap-3"
          style={{ gridTemplateColumns: `${leftCol} minmax(0,1fr) ${rightCol}` }}
        >
          {libraryOpen ? (
            <Library onCollapse={toggleLibrary} />
          ) : (
            <aside className="panel flex min-h-0 flex-col items-center gap-3 py-2.5" aria-label="Biblioteca recolhida">
              <button
                type="button"
                className="btn btn-icon btn-ghost"
                title="Expandir biblioteca (Ctrl+B)"
                aria-label="Expandir biblioteca"
                onClick={toggleLibrary}
              >
                <PanelLeftOpen size={16} strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={toggleLibrary}
                title="Expandir biblioteca (Ctrl+B)"
                className="flex flex-1 items-center justify-center text-xs font-medium tracking-wide text-muted transition-colors hover:text-white"
                style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
              >
                Biblioteca
              </button>
            </aside>
          )}
          <ScreenMap />
          {rundownOpen ? (
            <Rundown onCollapse={toggleRundown} />
          ) : (
            <aside className="panel flex min-h-0 flex-col items-center gap-3 py-2.5" aria-label="Roteiro recolhido">
              <button
                type="button"
                className="btn btn-icon btn-ghost"
                title="Expandir roteiro"
                aria-label="Expandir roteiro"
                onClick={toggleRundown}
              >
                <PanelRightOpen size={16} strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={toggleRundown}
                title="Expandir roteiro"
                className="flex flex-1 items-center justify-center text-xs font-medium tracking-wide text-muted transition-colors hover:text-white"
                style={{ writingMode: 'vertical-rl' }}
              >
                Roteiro
              </button>
            </aside>
          )}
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
