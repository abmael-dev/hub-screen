/**
 * Engine de comandos — núcleo puro e determinístico (exceto relógio/ids).
 * Usado pelo processo main do Electron (fonte da verdade) e pelo modo
 * navegador (fallback sem Electron).
 */
import type {
  IdleBackground, MediaItem, MediaKind, RundownItem, ScreenConfig, ScreenGroup, ScreenLive, ScreenTarget, SharedState
} from './types'
import { SEED_GROUPS, SEED_LIBRARY, SEED_RUNDOWN, SEED_SCREENS } from './seed'

export const LIMITS = {
  screenName: 24,
  screenDesc: 40,
  groupName: 24,
  projectName: 48,
  maxScreens: 6
} as const

/** ID especial de controlledScreenId para controlar todas as telas de projeção ao mesmo tempo. */
export const ALL_SCREENS_ID = '__all__'

export interface AppState extends SharedState {
  controlledScreenId: string
  defaultTarget: ScreenTarget
  cursor: number
  projectName: string
}

export type Command =
  | { type: 'send'; mediaId: string; target: ScreenTarget; index?: number }
  | { type: 'clear'; target: ScreenTarget }
  | { type: 'toggleBlackout'; screenId: string }
  | { type: 'setGlobalBlackout'; on: boolean }
  | { type: 'step'; screenId: string; delta: number }
  | { type: 'togglePlay'; screenId: string }
  | { type: 'toggleAudio'; screenId: string }
  | { type: 'setVolume'; screenId: string; volume: number }
  | { type: 'setFit'; screenId: string; fit: 'contain' | 'cover' }
  | { type: 'setZoom'; screenId: string; zoom: number }
  | { type: 'setPan'; screenId: string; panX?: number; panY?: number }
  | { type: 'toggleLoop'; mediaId: string }
  | { type: 'seek'; screenId: string; sec: number }
  | { type: 'setBackground'; screenId: string; bg: IdleBackground }
  | { type: 'updateScreen'; id: string; patch: Partial<ScreenConfig> }
  | { type: 'addScreen'; screen?: Partial<ScreenConfig> }
  | { type: 'removeScreen'; id: string }
  | { type: 'saveGroup'; group: ScreenGroup }
  | { type: 'removeGroup'; id: string }
  | { type: 'applySettings'; screens: ScreenConfig[]; groups?: ScreenGroup[]; projectName?: string }
  | { type: 'setRundownTarget'; itemId: string; target: ScreenTarget }
  | { type: 'setRundownScreen'; itemId: string; screenId: string; mediaId: string }
  | { type: 'addToRundown'; mediaId: string; target?: ScreenTarget; label?: string; subtitle?: string }
  | { type: 'updateRundownItem'; id: string; patch: Partial<Pick<RundownItem, 'label' | 'subtitle' | 'mediaId' | 'target' | 'screens'>> }
  | { type: 'duplicateRundownItem'; id: string }
  | { type: 'removeFromRundown'; id: string }
  | { type: 'clearRundown' }
  | { type: 'moveRundown'; from: number; to: number }
  | { type: 'goRundown'; index: number }
  | { type: 'nextRundown' }
  | { type: 'prevRundown' }
  | { type: 'addMedia'; items: MediaItem[] }
  | { type: 'updateMedia'; id: string; patch: Partial<MediaItem> }
  | { type: 'removeMedia'; id: string }
  | { type: 'addText'; title: string; raw: string }
  | { type: 'select'; screenId: string }
  | { type: 'setDefaultTarget'; target: ScreenTarget }
  | { type: 'setProjectName'; name: string }

export const uid = () => Math.random().toString(36).slice(2, 10)

export function createInitialState(): AppState {
  return {
    screens: SEED_SCREENS,
    groups: SEED_GROUPS,
    library: SEED_LIBRARY,
    rundown: SEED_RUNDOWN,
    live: {},
    globalBlackout: false,
    controlledScreenId: SEED_SCREENS[0].id,
    defaultTarget: { type: 'all' },
    cursor: -1,
    projectName: 'Formatura de Engenharia'
  }
}

export function toAppState(s: AppState): AppState {
  return {
    screens: s.screens, groups: s.groups, library: s.library, rundown: s.rundown, live: s.live,
    globalBlackout: s.globalBlackout, controlledScreenId: s.controlledScreenId, defaultTarget: s.defaultTarget,
    cursor: s.cursor, projectName: s.projectName
  }
}

/** Estado que vale a pena salvar em disco (sem o "ao vivo"). */
export function toPersisted(s: AppState): AppState {
  return { ...toAppState(s), live: {}, cursor: -1, globalBlackout: false }
}

export function resolveTarget(s: Pick<SharedState, 'screens' | 'groups'>, t: ScreenTarget): string[] {
  const usable = s.screens.filter((x) => x.enabled && x.role === 'projection')
  switch (t.type) {
    case 'all': return usable.map((x) => x.id)
    case 'screen': return usable.filter((x) => x.id === t.screenId).map((x) => x.id)
    case 'group': {
      const grp = s.groups.find((x) => x.id === t.groupId)
      return usable.filter((x) => grp?.screenIds.includes(x.id)).map((x) => x.id)
    }
  }
}

export function targetLabel(s: Pick<SharedState, 'screens' | 'groups'>, t: ScreenTarget): string {
  if (t.type === 'all') return 'Todas'
  if (t.type === 'group') return s.groups.find((g) => g.id === t.groupId)?.name ?? 'Grupo'
  return s.screens.find((x) => x.id === t.screenId)?.name ?? 'Tela'
}

export function kindLabel(k: MediaKind) {
  return { slide: 'Slides', video: 'Vídeo', image: 'Imagem', text: 'Texto' }[k]
}

const emptyLive = (): ScreenLive => ({ index: 0, blackout: false, playing: false, startedAt: 0, pausedAt: 0, audio: false, volume: 1 })

/** Resolve quais IDs de tela devem receber comandos de controle (uma tela ou todas de projeção). */
function controlTargets(s: AppState, screenId: string): string[] {
  if (screenId === ALL_SCREENS_ID) {
    return s.screens.filter((x) => x.enabled && x.role === 'projection').map((x) => x.id)
  }
  return screenId ? [screenId] : []
}

function send(s: AppState, mediaId: string, target: ScreenTarget, index = 0, now = Date.now()): AppState {
  const live = { ...s.live }
  resolveTarget(s, target).forEach((id, i) => {
    live[id] = { ...emptyLive(), mediaId, index, playing: true, startedAt: now, audio: i === 0, volume: s.live[id]?.volume ?? 1 }
  })
  return { ...s, live }
}

function goRundown(s: AppState, i: number, now = Date.now()): AppState {
  const it = s.rundown[i]
  if (!it) return s
  if (it.screens) {
    const live = { ...s.live }
    let audioAssigned = false
    for (const sc of s.screens) {
      if (!sc.enabled || sc.role !== 'projection') continue
      const val = it.screens[sc.id]
      if (!val) continue
      if (val === '__clear__') {
        live[sc.id] = { ...emptyLive(), blackout: live[sc.id]?.blackout ?? false }
      } else {
        live[sc.id] = { ...emptyLive(), mediaId: val, index: 0, playing: true, startedAt: now, audio: !audioAssigned, volume: s.live[sc.id]?.volume ?? 1 }
        audioAssigned = true
      }
    }
    return { ...s, live, cursor: i }
  }
  return { ...send(s, it.mediaId, it.target, 0, now), cursor: i }
}

export function applyCommand(s: AppState, c: Command, now = Date.now()): AppState {
  switch (c.type) {
    case 'send': return send(s, c.mediaId, c.target, c.index, now)

    case 'clear': {
      const live = { ...s.live }
      resolveTarget(s, c.target).forEach((id) => { live[id] = { ...emptyLive(), blackout: live[id]?.blackout ?? false } })
      return { ...s, live }
    }

    case 'toggleBlackout': {
      const ids = controlTargets(s, c.screenId)
      if (!ids.length) return s
      const anyOff = ids.some((id) => !(s.live[id]?.blackout ?? false))
      const live = { ...s.live }
      for (const id of ids) {
        const cur = live[id] ?? emptyLive()
        live[id] = { ...cur, blackout: ids.length > 1 ? anyOff : !cur.blackout }
      }
      return { ...s, live }
    }

    case 'setGlobalBlackout': return { ...s, globalBlackout: c.on }

    case 'step': {
      const ids = controlTargets(s, c.screenId)
      let changed = false
      const live = { ...s.live }
      for (const id of ids) {
        const cur = live[id]
        const m = s.library.find((x) => x.id === cur?.mediaId)
        const len = m?.pages?.length ?? m?.texts?.length ?? 0
        if (!cur || len < 2) continue
        const index = m?.loop
          ? (cur.index + c.delta + len) % len
          : Math.min(len - 1, Math.max(0, cur.index + c.delta))
        if (index !== cur.index) {
          live[id] = { ...cur, index }
          changed = true
        }
      }
      return changed ? { ...s, live } : s
    }

    case 'toggleAudio': {
      const ids = controlTargets(s, c.screenId).filter((id) => !!s.live[id]?.mediaId)
      if (!ids.length) return s
      const anyOn = ids.some((id) => !!s.live[id]?.audio && (s.live[id]?.volume ?? 1) > 0)
      const nextAudio = !anyOn
      const live = { ...s.live }
      for (const id of ids) {
        const cur = live[id]!
        const nextVolume = nextAudio && (cur.volume ?? 1) === 0 ? 1 : (cur.volume ?? 1)
        live[id] = { ...cur, audio: nextAudio, volume: nextVolume }
      }
      return { ...s, live }
    }

    case 'setVolume': {
      const ids = controlTargets(s, c.screenId).filter((id) => !!s.live[id]?.mediaId)
      if (!ids.length) return s
      const volume = Math.min(1, Math.max(0, c.volume))
      const live = { ...s.live }
      for (const id of ids) {
        live[id] = { ...live[id]!, volume, audio: volume > 0 }
      }
      return { ...s, live }
    }

    case 'setFit': {
      const ids = controlTargets(s, c.screenId).filter((id) => !!s.live[id]?.mediaId)
      if (!ids.length) return s
      const live = { ...s.live }
      for (const id of ids) {
        const cur = live[id]!
        const nextZoom = c.fit === 'cover' ? Math.max(1, cur.zoom ?? 1) : 1
        live[id] = { ...cur, fit: c.fit, zoom: nextZoom }
      }
      return { ...s, live }
    }

    case 'setZoom': {
      const ids = controlTargets(s, c.screenId).filter((id) => !!s.live[id]?.mediaId)
      if (!ids.length) return s
      const live = { ...s.live }
      for (const id of ids) {
        const cur = live[id]!
        const minZoom = cur.fit === 'cover' ? 1 : 0.5
        const zoom = Math.round(Math.min(2.5, Math.max(minZoom, c.zoom)) * 100) / 100
        live[id] = { ...cur, zoom }
      }
      return { ...s, live }
    }

    case 'setPan': {
      const ids = controlTargets(s, c.screenId).filter((id) => !!s.live[id]?.mediaId)
      if (!ids.length) return s
      const clamp = (v: number) => Math.round(Math.min(50, Math.max(-50, v)))
      const live = { ...s.live }
      for (const id of ids) {
        const cur = live[id]!
        live[id] = {
          ...cur,
          panX: c.panX !== undefined ? clamp(c.panX) : (cur.panX ?? 0),
          panY: c.panY !== undefined ? clamp(c.panY) : (cur.panY ?? 0)
        }
      }
      return { ...s, live }
    }

    case 'toggleLoop': {
      const m = s.library.find((x) => x.id === c.mediaId)
      if (!m) return s
      const nextLoop = !m.loop
      const library = s.library.map((x) => (x.id === c.mediaId ? { ...x, loop: nextLoop } : x))
      // Se ligou loop num vídeo que já tinha passado do fim, reinicia o relógio
      const live = { ...s.live }
      if (nextLoop && m.kind === 'video' && m.durationSec) {
        for (const [id, l] of Object.entries(live)) {
          if (l.mediaId !== c.mediaId) continue
          const pos = l.playing ? (now - l.startedAt) / 1000 : l.pausedAt
          if (pos >= m.durationSec) {
            live[id] = { ...l, startedAt: now, pausedAt: 0, playing: true }
          }
        }
      }
      return { ...s, library, live }
    }

    case 'togglePlay': {
      const ids = controlTargets(s, c.screenId).filter((id) => !!s.live[id]?.mediaId)
      if (!ids.length) return s
      const live = { ...s.live }
      if (c.screenId === ALL_SCREENS_ID) {
        const anyPlaying = ids.some((id) => {
          const l = live[id]!
          const m = s.library.find((x) => x.id === l.mediaId)
          if (m?.kind !== 'video') return false
          const dur = m.durationSec ?? 0
          const pos = (now - l.startedAt) / 1000
          return l.playing && (m.loop || !dur || pos < dur)
        })
        for (const id of ids) {
          const l = live[id]!
          const m = s.library.find((x) => x.id === l.mediaId)
          if (m?.kind !== 'video') continue
          const dur = m.durationSec ?? 0
          const rawPos = l.playing ? (now - l.startedAt) / 1000 : l.pausedAt
          const pos = dur > 0 && m.loop ? rawPos % dur : (dur > 0 ? Math.min(rawPos, dur) : rawPos)
          const resumePos = dur > 0 && !m.loop && pos >= dur ? 0 : pos
          live[id] = anyPlaying
            ? { ...l, playing: false, pausedAt: pos }
            : { ...l, playing: true, startedAt: now - resumePos * 1000, pausedAt: resumePos }
        }
        return { ...s, live }
      }
      // Controla apenas a tela selecionada (para controlar todas, use "Controlar todas" / tecla 0)
      const cur = s.live[c.screenId]
      if (!cur?.mediaId) return s
      const m = s.library.find((x) => x.id === cur.mediaId)
      const dur = m?.durationSec ?? 0
      const rawPos = cur.playing ? (now - cur.startedAt) / 1000 : cur.pausedAt
      // Se vídeo sem loop já chegou ao fim, reinicia do início
      if (cur.playing && dur > 0 && !m?.loop && rawPos >= dur) {
        live[c.screenId] = { ...cur, playing: true, startedAt: now, pausedAt: 0 }
        return { ...s, live }
      }
      const pos = dur > 0 && m?.loop ? rawPos % dur : (dur > 0 ? Math.min(rawPos, dur) : rawPos)
      const resumePos = !cur.playing && dur > 0 && !m?.loop && pos >= dur ? 0 : pos
      live[c.screenId] = cur.playing
        ? { ...cur, playing: false, pausedAt: pos }
        : { ...cur, playing: true, startedAt: now - resumePos * 1000, pausedAt: resumePos }
      return { ...s, live }
    }

    case 'seek': {
      const ids = controlTargets(s, c.screenId).filter((id) => !!s.live[id]?.mediaId)
      if (!ids.length) return s
      const live = { ...s.live }
      for (const id of ids) {
        const l = live[id]!
        live[id] = { ...l, startedAt: now - c.sec * 1000, pausedAt: c.sec }
      }
      return { ...s, live }
    }

    case 'setBackground':
      return { ...s, screens: s.screens.map((x) => (x.id === c.screenId ? { ...x, background: c.bg } : x)) }

    case 'updateScreen': {
      const patch = { ...c.patch }
      if (typeof patch.name === 'string') patch.name = patch.name.slice(0, LIMITS.screenName)
      if (typeof patch.description === 'string') patch.description = patch.description.slice(0, LIMITS.screenDesc)
      return { ...s, screens: s.screens.map((x) => (x.id === c.id ? { ...x, ...patch, id: x.id } : x)) }
    }

    case 'addScreen': {
      if (s.screens.length >= LIMITS.maxScreens) return s
      const nextNum = s.screens.length === 0 ? 0 : s.screens.length
      const defaultName = nextNum === 0 ? 'Tela principal' : `Tela ${nextNum}`
      const sc: ScreenConfig = {
        id: `tela-${uid()}`, name: defaultName, description: nextNum === 0 ? 'Monitor do computador' : 'Nova saída', width: 1920, height: 1080,
        role: 'projection', enabled: true, background: SEED_SCREENS[0].background, ...c.screen
      }
      return { ...s, screens: [...s.screens, sc] }
    }

    case 'removeScreen': {
      const { [c.id]: _removed, ...live } = s.live
      return {
        ...s,
        live,
        screens: s.screens.filter((x) => x.id !== c.id),
        groups: s.groups.map((g) => ({ ...g, screenIds: g.screenIds.filter((x) => x !== c.id) })),
        controlledScreenId: s.controlledScreenId === c.id ? (s.screens.find((x) => x.id !== c.id)?.id ?? '') : s.controlledScreenId
      }
    }

    case 'saveGroup': {
      const grp = { ...c.group, name: c.group.name.slice(0, LIMITS.groupName) }
      const exists = s.groups.some((x) => x.id === grp.id)
      return { ...s, groups: exists ? s.groups.map((x) => (x.id === grp.id ? grp : x)) : [...s.groups, grp] }
    }

    case 'removeGroup': return { ...s, groups: s.groups.filter((g) => g.id !== c.id) }

    case 'applySettings': {
      const nextScreens = c.screens.slice(0, LIMITS.maxScreens).map((sc) => ({
        ...sc,
        name: (sc.name.trim() || 'Tela').slice(0, LIMITS.screenName),
        description: sc.description.slice(0, LIMITS.screenDesc),
        width: Math.min(7680, Math.max(320, Number(sc.width) || 1920)),
        height: Math.min(4320, Math.max(240, Number(sc.height) || 1080))
      }))
      const validIds = new Set(nextScreens.map((x) => x.id))
      const rawGroups = c.groups ?? s.groups
      const nextGroups = rawGroups.map((g) => ({
        ...g,
        name: (g.name.trim() || 'Grupo').slice(0, LIMITS.groupName),
        screenIds: g.screenIds.filter((id) => validIds.has(id))
      }))
      const live: Record<string, ScreenLive> = {}
      for (const [id, l] of Object.entries(s.live)) {
        if (validIds.has(id)) live[id] = l
      }
      const controlledScreenId =
        s.controlledScreenId === ALL_SCREENS_ID || validIds.has(s.controlledScreenId)
          ? s.controlledScreenId
          : (nextScreens.find((x) => x.role === 'projection')?.id ?? nextScreens[0]?.id ?? '')
      const projectName = typeof c.projectName === 'string'
        ? c.projectName.slice(0, LIMITS.projectName)
        : s.projectName
      return { ...s, screens: nextScreens, groups: nextGroups, live, controlledScreenId, projectName }
    }

    case 'setRundownTarget':
      return { ...s, rundown: s.rundown.map((r) => (r.id === c.itemId ? { ...r, target: c.target } : r)) }

    case 'setRundownScreen':
      return {
        ...s,
        rundown: s.rundown.map((r) => {
          if (r.id !== c.itemId) return r
          // Se ainda não tinha configuração por tela, inicializa com o comportamento atual do target/mediaId
          const base: Record<string, string> = r.screens
            ? { ...r.screens }
            : Object.fromEntries(resolveTarget(s, r.target).map((sid) => [sid, r.mediaId]))
          if (!c.mediaId) delete base[c.screenId]
          else base[c.screenId] = c.mediaId
          return { ...r, screens: base }
        })
      }

    case 'addToRundown': {
      const m = s.library.find((x) => x.id === c.mediaId)
      if (!m) return s
      const item: RundownItem = {
        id: uid(),
        label: c.label?.trim() || m.title.replace(/\.\w+$/, ''),
        subtitle: c.subtitle?.trim() || kindLabel(m.kind),
        mediaId: m.id,
        target: c.target ?? s.defaultTarget
      }
      return { ...s, rundown: [...s.rundown, item] }
    }

    case 'updateRundownItem':
      return {
        ...s,
        rundown: s.rundown.map((r) => (r.id === c.id ? { ...r, ...c.patch, id: r.id } : r))
      }

    case 'duplicateRundownItem': {
      const idx = s.rundown.findIndex((r) => r.id === c.id)
      if (idx < 0) return s
      const orig = s.rundown[idx]
      const copy: RundownItem = { ...orig, id: uid(), label: `${orig.label} (cópia)` }
      const next = [...s.rundown]
      next.splice(idx + 1, 0, copy)
      return { ...s, rundown: next }
    }

    case 'removeFromRundown': return { ...s, rundown: s.rundown.filter((r) => r.id !== c.id), cursor: -1 }
    case 'clearRundown': return { ...s, rundown: [], cursor: -1 }

    case 'moveRundown': {
      const list = [...s.rundown]
      const [it] = list.splice(c.from, 1)
      if (!it) return s
      list.splice(Math.min(c.to, list.length), 0, it)
      return { ...s, rundown: list, cursor: -1 }
    }

    case 'goRundown': return goRundown(s, c.index, now)
    case 'nextRundown': return s.cursor < s.rundown.length - 1 ? goRundown(s, s.cursor + 1, now) : s
    case 'prevRundown': return s.cursor > 0 ? goRundown(s, s.cursor - 1, now) : s

    case 'addMedia': return { ...s, library: [...c.items, ...s.library] }
    case 'updateMedia': return { ...s, library: s.library.map((m) => (m.id === c.id ? { ...m, ...c.patch, id: m.id } : m)) }
    case 'removeMedia': {
      if (SEED_LIBRARY.some((m) => m.id === c.id)) return s
      const live = { ...s.live }
      for (const [sid, l] of Object.entries(live)) {
        if (l.mediaId === c.id) live[sid] = { ...emptyLive(), blackout: l.blackout }
      }
      const rundown = s.rundown
        .filter((r) => r.screens || r.mediaId !== c.id)
        .map((r) => {
          if (!r.screens) return r
          const nextScreens = Object.fromEntries(Object.entries(r.screens).filter(([, mid]) => mid !== c.id))
          return { ...r, screens: nextScreens }
        })
      const cursor = s.cursor >= rundown.length ? -1 : s.cursor
      return {
        ...s,
        live,
        library: s.library.filter((m) => m.id !== c.id),
        rundown,
        cursor
      }
    }

    case 'addText': {
      const texts = c.raw.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean)
      if (!texts.length) return s
      return { ...s, library: [{ id: uid(), kind: 'text', title: c.title, gradient: 'linear-gradient(135deg,#222a4a,#3b2f7a)', texts }, ...s.library] }
    }

    case 'select': return { ...s, controlledScreenId: c.screenId }
    case 'setDefaultTarget': return { ...s, defaultTarget: c.target }
    case 'setProjectName': return { ...s, projectName: c.name.slice(0, LIMITS.projectName) }

    default: return s
  }
}
