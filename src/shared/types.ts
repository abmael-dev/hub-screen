export type MediaKind = 'slide' | 'video' | 'image' | 'text'

export interface SlidePage {
  title: string
  subtitle?: string
}

export interface MediaItem {
  id: string
  kind: MediaKind
  title: string
  /** CSS gradient usado como miniatura / fundo quando não há arquivo real */
  gradient: string
  /** URL (blob:) de arquivo real importado */
  src?: string
  durationSec?: number
  loop?: boolean
  /** slides: páginas / text: trechos já quebrados */
  pages?: SlidePage[]
  texts?: string[]
}

export type IdleBackground =
  | { type: 'color'; value: string }
  | { type: 'gradient'; value: string }
  | { type: 'image'; value: string }
  | { type: 'logo'; value: string }

export interface ScreenConfig {
  id: string
  name: string
  description: string
  width: number
  height: number
  role: 'projection' | 'stage'
  enabled: boolean
  /** Monitor/projetor físico associado (Electron Display.id). Sem ele = janela flutuante. */
  displayId?: number
  background: IdleBackground
}

export interface ScreenGroup {
  id: string
  name: string
  screenIds: string[]
}

export type ScreenTarget =
  | { type: 'screen'; screenId: string }
  | { type: 'group'; groupId: string }
  | { type: 'all' }

export interface ScreenLive {
  mediaId?: string
  /** índice do slide/página/texto */
  index: number
  blackout: boolean
  /** relógio compartilhado do vídeo */
  playing: boolean
  startedAt: number
  pausedAt: number
  /** só a tela mestre emite áudio */
  audio: boolean
  /** volume do vídeo (0 a 1, padrão 1) */
  volume?: number
  /** ajuste de enquadramento (padrão 'contain') */
  fit?: 'contain' | 'cover'
  /** fator de zoom (0.5 a 2.5, padrão 1) */
  zoom?: number
  /** deslocamento horizontal do enquadramento (-50 a 50, padrão 0) */
  panX?: number
  /** deslocamento vertical do enquadramento (-50 a 50, padrão 0) */
  panY?: number
}

export interface RundownItem {
  id: string
  label: string
  subtitle: string
  mediaId: string
  target: ScreenTarget
  /** Configuração por tela: screenId -> mediaId | '__clear__' (ausente = manter). */
  screens?: Record<string, string>
}

export interface SharedState {
  screens: ScreenConfig[]
  groups: ScreenGroup[]
  library: MediaItem[]
  rundown: RundownItem[]
  live: Record<string, ScreenLive>
  globalBlackout: boolean
}
