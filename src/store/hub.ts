import { create } from 'zustand'
import {
  applyCommand, createInitialState, toAppState, toPersisted, uid, type AppState, type Command
} from '@/shared/engine'
import { hydrateScreens, hydrateSeedLibrary } from '@/shared/seed'
import { probePdfPages } from '@/components/pdf'
import type { DisplayInfo } from '@/shared/hub-api'
import type { IdleBackground, MediaItem, MediaKind, ScreenConfig, ScreenGroup, ScreenTarget } from '@/shared/types'

export { ALL_SCREENS_ID, resolveTarget, targetLabel, kindLabel } from '@/shared/engine'

/** true quando rodando dentro do Electron (preload expôs window.hub). */
export const isElectron = typeof window !== 'undefined' && !!window.hub

export interface ImportingItem {
  id: string
  title: string
  kind: MediaKind
  stage: string
  progress: number
}

interface Runtime {
  ready: boolean
  displays: DisplayInfo[]
  outputsOpen: boolean
  importing: ImportingItem[]
  recentMediaIds: string[]
}

interface Actions {
  dispatch(cmd: Command): void
  send(mediaId: string, target: ScreenTarget, index?: number): void
  clear(target: ScreenTarget): void
  toggleBlackout(screenId: string): void
  setGlobalBlackout(on: boolean): void
  step(screenId: string, delta: number): void
  togglePlay(screenId: string): void
  toggleAudio(screenId: string): void
  setVolume(screenId: string, volume: number): void
  setFit(screenId: string, fit: 'contain' | 'cover'): void
  setZoom(screenId: string, zoom: number): void
  setPan(screenId: string, pan: { panX?: number; panY?: number }): void
  toggleLoop(mediaId: string): void
  seek(screenId: string, sec: number): void
  setBackground(screenId: string, bg: IdleBackground): void
  setBackgroundFile(screenId: string, file: File): Promise<void>
  updateScreen(id: string, patch: Partial<ScreenConfig>): void
  addScreen(): void
  removeScreen(id: string): void
  saveGroup(g: ScreenGroup): void
  removeGroup(id: string): void
  applySettings(screens: ScreenConfig[], groups?: ScreenGroup[], projectName?: string): void
  setRundownTarget(itemId: string, target: ScreenTarget): void
  setRundownScreen(itemId: string, screenId: string, mediaId: string): void
  addToRundown(mediaId: string, target?: ScreenTarget, label?: string, subtitle?: string): void
  updateRundownItem(id: string, patch: Partial<Pick<import('@/shared/types').RundownItem, 'label' | 'subtitle' | 'mediaId' | 'target' | 'screens'>>): void
  duplicateRundownItem(id: string): void
  removeFromRundown(id: string): void
  clearRundown(): void
  moveRundown(from: number, to: number): void
  goRundown(i: number): void
  nextRundown(): void
  prevRundown(): void
  importFiles(files: FileList | File[]): Promise<MediaItem[]>
  importDialog(): Promise<MediaItem[]>
  removeMedia(id: string): void
  addText(title: string, raw: string): void
  select(screenId: string): void
  setDefaultTarget(t: ScreenTarget): void
  setProjectName(name: string): void
  detectScreens(): Promise<void>
  setOutputsOpen(open: boolean): void
  openOutput(screenId: string): void
}

export type HubStore = AppState & Runtime & Actions

// ---------- Transporte ----------
const LS_KEY = 'hub-slide-v2'
const CH = 'hub-slide-sync'
let channel: BroadcastChannel | null = null

function localApply(cmd: Command) {
  const next = applyCommand(toAppState(useHub.getState()), cmd)
  useHub.setState(next)
  try { localStorage.setItem(LS_KEY, JSON.stringify(toPersisted({ ...next, library: next.library.filter((m) => !m.src?.startsWith('blob:')) }))) } catch { /* cota */ }
  channel?.postMessage({ type: 'state', state: toAppState(next) })
}

function dispatch(cmd: Command) {
  if (window.hub) void window.hub.command(cmd)
  else localApply(cmd)
}

function probeDuration(src: string): Promise<number | undefined> {
  return new Promise((res) => {
    const v = document.createElement('video')
    v.preload = 'metadata'
    v.onloadedmetadata = () => res(Number.isFinite(v.duration) ? v.duration : undefined)
    v.onerror = () => res(undefined)
    v.src = src
  })
}

/** Lê duração dos vídeos e quantidade de páginas dos slides PDF importados. */
async function enrich(items: MediaItem[]) {
  for (const m of items) {
    if (!m.src) continue
    if (m.kind === 'video' && !m.durationSec) {
      const durationSec = await probeDuration(m.src)
      if (durationSec) dispatch({ type: 'updateMedia', id: m.id, patch: { durationSec } })
    } else if (m.kind === 'slide' && !m.pages?.length) {
      const count = await probePdfPages(m.src)
      if (count) {
        const pages = Array.from({ length: count }, (_, i) => ({ title: `Slide ${i + 1}` }))
        dispatch({ type: 'updateMedia', id: m.id, patch: { pages } })
      }
    }
  }
}

function kindOfFile(f: File): MediaKind | null {
  const lower = f.name.toLowerCase()
  if (f.type === 'application/pdf' || lower.endsWith('.pdf') || lower.endsWith('.pptx')) return 'slide'
  return f.type.startsWith('video/') ? 'video' : f.type.startsWith('image/') ? 'image' : null
}

// ---------- Store ----------
export const useHub = create<HubStore>()((_set, get) => ({
  ...createInitialState(),
  ready: false,
  displays: [],
  outputsOpen: false,
  importing: [],
  recentMediaIds: [],

  dispatch,
  send: (mediaId, target, index) => dispatch({ type: 'send', mediaId, target, index }),
  clear: (target) => dispatch({ type: 'clear', target }),
  toggleBlackout: (screenId) => dispatch({ type: 'toggleBlackout', screenId }),
  setGlobalBlackout: (on) => dispatch({ type: 'setGlobalBlackout', on }),
  step: (screenId, delta) => dispatch({ type: 'step', screenId, delta }),
  togglePlay: (screenId) => dispatch({ type: 'togglePlay', screenId }),
  toggleAudio: (screenId) => dispatch({ type: 'toggleAudio', screenId }),
  setVolume: (screenId, volume) => dispatch({ type: 'setVolume', screenId, volume }),
  setFit: (screenId, fit) => dispatch({ type: 'setFit', screenId, fit }),
  setZoom: (screenId, zoom) => dispatch({ type: 'setZoom', screenId, zoom }),
  setPan: (screenId, pan) => dispatch({ type: 'setPan', screenId, ...pan }),
  toggleLoop: (mediaId) => dispatch({ type: 'toggleLoop', mediaId }),
  seek: (screenId, sec) => dispatch({ type: 'seek', screenId, sec }),
  setBackground: (screenId, bg) => dispatch({ type: 'setBackground', screenId, bg }),
  async setBackgroundFile(screenId, file) {
    if (window.hub) {
      const [item] = await window.hub.importPaths([window.hub.pathForFile(file)])
      if (item?.src) dispatch({ type: 'setBackground', screenId, bg: { type: 'image', value: item.src } })
    } else {
      dispatch({ type: 'setBackground', screenId, bg: { type: 'image', value: URL.createObjectURL(file) } })
    }
  },
  updateScreen: (id, patch) => dispatch({ type: 'updateScreen', id, patch }),
  addScreen: () => dispatch({ type: 'addScreen' }),
  removeScreen: (id) => dispatch({ type: 'removeScreen', id }),
  saveGroup: (group) => dispatch({ type: 'saveGroup', group }),
  removeGroup: (id) => dispatch({ type: 'removeGroup', id }),
  applySettings: (screens, groups, projectName) => dispatch({ type: 'applySettings', screens, groups, projectName }),
  setRundownTarget: (itemId, target) => dispatch({ type: 'setRundownTarget', itemId, target }),
  setRundownScreen: (itemId, screenId, mediaId) => dispatch({ type: 'setRundownScreen', itemId, screenId, mediaId }),
  addToRundown: (mediaId, target, label, subtitle) => dispatch({ type: 'addToRundown', mediaId, target, label, subtitle }),
  updateRundownItem: (id, patch) => dispatch({ type: 'updateRundownItem', id, patch }),
  duplicateRundownItem: (id) => dispatch({ type: 'duplicateRundownItem', id }),
  removeFromRundown: (id) => dispatch({ type: 'removeFromRundown', id }),
  clearRundown: () => dispatch({ type: 'clearRundown' }),
  moveRundown: (from, to) => dispatch({ type: 'moveRundown', from, to }),
  goRundown: (index) => dispatch({ type: 'goRundown', index }),
  nextRundown: () => dispatch({ type: 'nextRundown' }),
  prevRundown: () => dispatch({ type: 'prevRundown' }),

  async importFiles(files) {
    const list = Array.from(files)
    const placeholders: ImportingItem[] = list
      .map((f) => {
        const kind = kindOfFile(f)
        if (!kind) return null
        const isPptx = f.name.toLowerCase().endsWith('.pptx')
        return {
          id: uid(),
          title: f.name,
          kind,
          stage: isPptx ? 'Convertendo apresentação…' : kind === 'slide' ? 'Lendo páginas do PDF…' : 'Carregando arquivo…',
          progress: 14
        }
      })
      .filter((x): x is ImportingItem => x !== null)

    const placeholderIds = new Set(placeholders.map((p) => p.id))
    const updatePlaceholders = (fn: (p: ImportingItem) => ImportingItem) => {
      if (!placeholderIds.size) return
      useHub.setState((s) => ({
        importing: s.importing.map((x) => (placeholderIds.has(x.id) ? fn(x) : x))
      }))
    }
    const clearPlaceholders = () => {
      if (!placeholderIds.size) return
      useHub.setState((s) => ({ importing: s.importing.filter((x) => !placeholderIds.has(x.id)) }))
    }
    const markRecent = (items: MediaItem[]) => {
      if (!items.length) return
      const ids = items.map((m) => m.id)
      useHub.setState((s) => ({ recentMediaIds: [...ids, ...s.recentMediaIds] }))
      setTimeout(() => {
        useHub.setState((s) => ({ recentMediaIds: s.recentMediaIds.filter((id) => !ids.includes(id)) }))
      }, 750)
    }

    if (placeholders.length) {
      useHub.setState((s) => ({ importing: [...placeholders, ...s.importing] }))
    }

    // Progresso suave assintótico enquanto arquivos/conversões rodam (para em ~82% até finalizar)
    const ticker = placeholders.length
      ? setInterval(() => {
          updatePlaceholders((p) => ({
            ...p,
            progress: p.progress < 82 ? Math.min(82, p.progress + Math.max(2, Math.round((84 - p.progress) * 0.16))) : p.progress
          }))
        }, 180)
      : null

    try {
      if (window.hub) {
        const paths = list.map((f) => window.hub!.pathForFile(f)).filter(Boolean)
        const items = await window.hub.importPaths(paths)
        if (items.length) {
          updatePlaceholders((p) => ({ ...p, stage: 'Preparando prévia…', progress: 92 }))
          await enrich(items)
          updatePlaceholders((p) => ({ ...p, stage: 'Pronto', progress: 100 }))
          await new Promise((r) => setTimeout(r, 180))
          markRecent(items)
        }
        return items
      }
      const items: MediaItem[] = []
      for (const f of list) {
        const kind = kindOfFile(f)
        if (!kind) continue
        if (f.name.toLowerCase().endsWith('.pptx')) {
          try {
            const res = await fetch('/__hub/convert-pptx', { method: 'POST', body: f })
            if (!res.ok) continue
            const pdfBlob = await res.blob()
            const src = URL.createObjectURL(pdfBlob)
            items.push({ id: uid(), kind: 'slide', title: f.name, gradient: 'linear-gradient(135deg,#181b26,#2d2a54)', src })
          } catch (err) {
            console.error('[media] falha ao converter pptx', f.name, err)
          }
          continue
        }
        const src = URL.createObjectURL(f)
        items.push({ id: uid(), kind, title: f.name, gradient: 'linear-gradient(135deg,#2a2f4a,#4a3f7a)', src })
      }
      if (items.length) {
        updatePlaceholders((p) => ({ ...p, stage: 'Preparando prévia…', progress: 92 }))
        dispatch({ type: 'addMedia', items })
        await enrich(items)
        updatePlaceholders((p) => ({ ...p, stage: 'Pronto', progress: 100 }))
        await new Promise((r) => setTimeout(r, 180))
        markRecent(items)
      }
      return items
    } finally {
      if (ticker) clearInterval(ticker)
      clearPlaceholders()
    }
  },
  async importDialog() {
    if (!window.hub) return []
    // Primeiro abre o seletor nativo sem mostrar animação; só anima depois que a pessoa escolher os arquivos
    const filePaths = await window.hub.pickDialog()
    if (!filePaths.length) return []

    const placeholders: ImportingItem[] = filePaths.map((p) => {
      const title = p.split(/[\\/]/).pop() || 'Arquivo'
      const lower = title.toLowerCase()
      const kind: MediaKind =
        lower.endsWith('.pdf') || lower.endsWith('.pptx')
          ? 'slide'
          : /\.(mp4|m4v|webm|mov|mkv|ogv)$/.test(lower)
            ? 'video'
            : 'image'
      const stage = lower.endsWith('.pptx')
        ? 'Convertendo apresentação…'
        : kind === 'slide'
          ? 'Lendo páginas do PDF…'
          : 'Carregando arquivo…'
      return { id: uid(), title, kind, stage, progress: 14 }
    })

    const placeholderIds = new Set(placeholders.map((p) => p.id))
    const updatePlaceholders = (fn: (p: ImportingItem) => ImportingItem) => {
      useHub.setState((s) => ({
        importing: s.importing.map((x) => (placeholderIds.has(x.id) ? fn(x) : x))
      }))
    }
    useHub.setState((s) => ({ importing: [...placeholders, ...s.importing] }))

    const ticker = setInterval(() => {
      updatePlaceholders((p) => ({
        ...p,
        progress: p.progress < 82 ? Math.min(82, p.progress + Math.max(2, Math.round((84 - p.progress) * 0.16))) : p.progress
      }))
    }, 180)

    try {
      const items = await window.hub.importPaths(filePaths)
      if (items.length) {
        updatePlaceholders((p) => ({ ...p, stage: 'Preparando prévia…', progress: 92 }))
        await enrich(items)
        updatePlaceholders((p) => ({ ...p, stage: 'Pronto', progress: 100 }))
        await new Promise((r) => setTimeout(r, 180))
        const ids = items.map((m) => m.id)
        useHub.setState((s) => ({ recentMediaIds: [...ids, ...s.recentMediaIds] }))
        setTimeout(() => {
          useHub.setState((s) => ({ recentMediaIds: s.recentMediaIds.filter((id) => !ids.includes(id)) }))
        }, 750)
      }
      return items
    } finally {
      clearInterval(ticker)
      useHub.setState((s) => ({ importing: s.importing.filter((x) => !placeholderIds.has(x.id)) }))
    }
  },
  removeMedia: (id) => dispatch({ type: 'removeMedia', id }),
  addText: (title, raw) => dispatch({ type: 'addText', title, raw }),
  select: (screenId) => dispatch({ type: 'select', screenId }),
  setDefaultTarget: (target) => dispatch({ type: 'setDefaultTarget', target }),
  setProjectName: (name) => dispatch({ type: 'setProjectName', name }),

  async detectScreens() {
    await window.hub?.detectScreens()
  },
  setOutputsOpen(open) {
    if (window.hub) { void window.hub.setOutputsOpen(open); return }
    if (open) get().screens.filter((s) => s.enabled).forEach((s) => get().openOutput(s.id))
    useHub.setState({ outputsOpen: open })
  },
  openOutput(screenId) {
    if (window.hub) { void window.hub.openOutput(screenId); return }
    window.open(`/output.html?screen=${encodeURIComponent(screenId)}`, `hub-out-${screenId}`, 'popup,width=960,height=540')
  }
}))

// ---------- Inicialização ----------

/** Janela de controle. Retorna função de cleanup. */
export function initControl(): () => void {
  const hub = window.hub
  if (hub) {
    const offs = [
      hub.onState((s) => useHub.setState({ ...s, ready: true })),
      hub.onDisplays((displays) => useHub.setState({ displays })),
      hub.onOutputs((outputsOpen) => useHub.setState({ outputsOpen }))
    ]
    void hub.getState().then((s) => {
      useHub.setState({ ...s, ready: true })
      const needsEnrich = s.library.filter((m) => m.src && ((m.kind === 'slide' && !m.pages?.length) || (m.kind === 'video' && !m.durationSec)))
      if (needsEnrich.length) void enrich(needsEnrich)
    })
    void hub.getDisplays().then((displays) => useHub.setState({ displays }))
    void hub.getOutputsOpen().then((outputsOpen) => useHub.setState({ outputsOpen }))
    return () => offs.forEach((f) => f())
  }

  // modo navegador: localStorage + BroadcastChannel para as janelas de saída
  try {
    const saved = localStorage.getItem(LS_KEY)
    if (saved) {
      const parsed = JSON.parse(saved) as AppState
      useHub.setState({
        ...createInitialState(),
        ...parsed,
        screens: hydrateScreens(parsed.screens ?? createInitialState().screens),
        library: hydrateSeedLibrary(parsed.library ?? [])
      })
    }
  } catch { /* ignore */ }
  useHub.setState({ ready: true })
  channel = new BroadcastChannel(CH)
  channel.onmessage = (e) => {
    if (e.data?.type === 'hello') channel?.postMessage({ type: 'state', state: toAppState(useHub.getState()) })
    else if (e.data?.type === 'cmd' && e.data.cmd) localApply(e.data.cmd as Command)
  }
  return () => { channel?.close(); channel = null }
}

/** Janela de saída: escuta o estado e pode despachar comandos (ex.: setas na tela de retorno). */
export function subscribeOutput(cb: (s: AppState) => void): () => void {
  const hub = window.hub
  if (hub) {
    const off = hub.onState(cb)
    void hub.getState().then(cb)
    return off
  }
  const ch = new BroadcastChannel(CH)
  ch.onmessage = (e) => { if (e.data?.type === 'state') cb(e.data.state) }
  ch.postMessage({ type: 'hello' })
  return () => ch.close()
}

export function sendOutputCommand(cmd: Command) {
  if (window.hub) {
    void window.hub.command(cmd)
    return
  }
  const ch = new BroadcastChannel(CH)
  ch.postMessage({ type: 'cmd', cmd })
  ch.close()
}
