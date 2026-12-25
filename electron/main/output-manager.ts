import { EventEmitter } from 'node:events'
import type { BrowserWindow } from 'electron'
import type { AppState } from '../../src/shared/engine'
import type { ScreenConfig } from '../../src/shared/types'
import type { DisplayManager } from './display-manager'
import type { StateService } from './state-service'
import { createOutputWindow } from './windows'

interface Entry { win: BrowserWindow; displayId: number | undefined }

/** Gerencia uma janela de saída por tela de projeção ativa. */
export class OutputManager extends EventEmitter {
  private windows = new Map<string, Entry>()
  private open = false
  private syncing = false
  private lastSignature = ''

  constructor(private state: StateService, private displays: DisplayManager) {
    super()
  }

  init() {
    this.state.on('change', (s: AppState) => {
      const sig = signature(s)
      if (sig !== this.lastSignature) { this.lastSignature = sig; if (this.open) this.sync() }
    })
    this.displays.on('change', () => { if (this.open) this.sync(true) })
  }

  isOpen() { return this.open }

  setOpen(open: boolean) {
    this.open = open
    if (open) this.sync(true)
    else this.closeAll()
    this.emit('change', open)
  }

  /** Abre (ou foca) a janela de uma tela específica, mesmo com as saídas "desligadas". */
  openOne(screenId: string) {
    const sc = this.state.get().screens.find((x) => x.id === screenId)
    if (!sc) return
    const cur = this.windows.get(screenId)
    if (cur && !cur.win.isDestroyed()) { cur.win.show(); return }
    this.create(sc)
  }

  closeAll() {
    for (const { win } of this.windows.values()) if (!win.isDestroyed()) win.destroy()
    this.windows.clear()
  }

  all(): BrowserWindow[] {
    return [...this.windows.values()].map((e) => e.win).filter((w) => !w.isDestroyed())
  }

  /** Garante uma janela por tela ativa; recria se o monitor mudou; fecha as removidas. */
  private sync(force = false) {
    this.syncing = true
    try {
      const wanted = this.state.get().screens.filter((s) => s.enabled && s.role === 'projection')
      const wantedIds = new Set(wanted.map((s) => s.id))

      for (const [id, e] of this.windows) {
        if (!wantedIds.has(id) || e.win.isDestroyed()) { if (!e.win.isDestroyed()) e.win.destroy(); this.windows.delete(id) }
      }
      for (const sc of wanted) {
        const cur = this.windows.get(sc.id)
        const rawDisplay = this.displays.find(sc.displayId)
        // Monitor principal sempre abre como janela flutuante para não cobrir o controle
        const display = rawDisplay && !this.displays.isPrimary(rawDisplay.id) ? rawDisplay : undefined
        const effective = display?.id
        if (cur && cur.displayId === effective && !force) continue
        if (cur && cur.displayId === effective && force) {
          if (display) cur.win.setBounds(display.bounds)
          continue
        }
        if (cur) { cur.win.destroy(); this.windows.delete(sc.id) }
        this.create(sc)
      }
    } finally {
      this.syncing = false
    }
  }

  private create(sc: ScreenConfig) {
    const rawDisplay = this.displays.find(sc.displayId)
    const display = rawDisplay && !this.displays.isPrimary(rawDisplay.id) ? rawDisplay : undefined
    const win = createOutputWindow(sc, display)
    this.windows.set(sc.id, { win, displayId: display?.id })
    win.on('closed', () => {
      const e = this.windows.get(sc.id)
      if (e?.win === win) this.windows.delete(sc.id)
      if (!this.syncing && this.open && this.windows.size === 0) {
        this.open = false
        this.emit('change', false)
      }
    })
  }
}

function signature(s: AppState) {
  return s.screens
    .filter((x) => x.enabled && x.role === 'projection')
    .map((x) => `${x.id}:${x.displayId ?? '-'}`)
    .join('|')
}
