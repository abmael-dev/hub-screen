import type { AppState, Command } from './engine'
import type { MediaItem } from './types'

export interface DisplayInfo {
  id: number
  label: string
  x: number
  y: number
  width: number
  height: number
  scaleFactor: number
  primary: boolean
}

/** API exposta pelo preload em `window.hub` (somente no Electron). */
export interface HubApi {
  platform: string
  getState(): Promise<AppState>
  command(cmd: Command): Promise<void>
  onState(cb: (s: AppState) => void): () => void

  /** Importa arquivos por caminho absoluto (copiados para a biblioteca do app). */
  importPaths(paths: string[]): Promise<MediaItem[]>
  /** Abre o diálogo nativo e retorna apenas os caminhos escolhidos (sem importar ainda). */
  pickDialog(): Promise<string[]>
  /** Abre o diálogo nativo de importação. */
  importDialog(): Promise<MediaItem[]>
  /** Caminho absoluto de um File vindo de <input type=file> ou drag & drop. */
  pathForFile(file: File): string

  getDisplays(): Promise<DisplayInfo[]>
  onDisplays(cb: (d: DisplayInfo[]) => void): () => void
  detectScreens(): Promise<void>

  getOutputsOpen(): Promise<boolean>
  setOutputsOpen(open: boolean): Promise<void>
  openOutput(screenId: string): Promise<void>
  onOutputs(cb: (open: boolean) => void): () => void

  /** Retorna a pasta padrão local para salvar projetos. */
  getDefaultProjectsDir(): Promise<string>
  /** Abre o seletor nativo de pasta para escolher onde salvar os projetos. */
  chooseProjectsDir(): Promise<string | null>

  windowMinimize(): Promise<void>
  windowToggleMaximize(): Promise<void>
  windowClose(): Promise<void>
  windowIsMaximized(): Promise<boolean>
  onWindowMaximized(cb: (maximized: boolean) => void): () => void
}

export const IPC = {
  getState: 'hub:getState',
  command: 'hub:command',
  state: 'hub:state',
  importPaths: 'media:importPaths',
  pickDialog: 'media:pickDialog',
  importDialog: 'media:importDialog',
  getDisplays: 'screens:getDisplays',
  displays: 'screens:displays',
  detect: 'screens:detect',
  getOutputsOpen: 'outputs:get',
  setOutputsOpen: 'outputs:set',
  openOutput: 'outputs:openOne',
  outputs: 'outputs:changed',
  getDefaultProjectsDir: 'projects:defaultDir',
  chooseProjectsDir: 'projects:chooseDir',
  windowMinimize: 'window:minimize',
  windowToggleMaximize: 'window:toggleMaximize',
  windowClose: 'window:close',
  windowIsMaximized: 'window:isMaximized',
  windowMaximizedChanged: 'window:maximizedChanged'
} as const

declare global {
  interface Window {
    hub?: HubApi
  }
}
