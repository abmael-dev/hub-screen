import { EventEmitter } from 'node:events'
import { unlink } from 'node:fs/promises'
import { basename, join } from 'node:path'
import {
  applyCommand, createInitialState, toAppState, toPersisted, type AppState, type Command
} from '../../src/shared/engine'
import { hydrateScreens, hydrateSeedLibrary } from '../../src/shared/seed'
import { MEDIA_SCHEME } from './media-protocol'
import { loadState, paths, saveStateDebounced } from './persistence'

/**
 * ShowEngine — fonte da verdade do estado ao vivo.
 * Recebe comandos, aplica o reducer compartilhado, persiste e emite 'change'.
 */
export class StateService extends EventEmitter {
  private state: AppState = createInitialState()

  async init() {
    const saved = await loadState()
    if (saved) {
      const initial = createInitialState()
      const screens = hydrateScreens(saved.screens ?? initial.screens)
      const library = hydrateSeedLibrary(saved.library ?? [])
      this.state = { ...initial, ...saved, screens, library, live: {}, cursor: -1, globalBlackout: false }
    }
  }

  get(): AppState {
    return this.state
  }

  dispatch(cmd: Command) {
    if (!cmd || typeof cmd !== 'object' || typeof (cmd as { type?: unknown }).type !== 'string') {
      throw new Error('Comando inválido')
    }
    const next = applyCommand(this.state, cmd)
    if (next === this.state) return
    const prev = this.state
    this.state = toAppState(next)
    if (cmd.type === 'removeMedia') {
      this.cleanupMediaFile(cmd.id, prev, this.state)
    }
    saveStateDebounced(toPersisted(this.state))
    this.emit('change', this.state, prev)
  }

  private cleanupMediaFile(mediaId: string, prev: AppState, next: AppState) {
    const removed = prev.library.find((m) => m.id === mediaId)
    const src = removed?.src
    if (!src || !src.startsWith(`${MEDIA_SCHEME}://`)) return
    const stillUsedInLib = next.library.some((m) => m.src === src)
    const stillUsedInBg = next.screens.some((sc) => sc.background.type === 'image' && sc.background.value === src)
    if (stillUsedInLib || stillUsedInBg) return
    try {
      const name = basename(decodeURIComponent(new URL(src).pathname))
      if (name) void unlink(join(paths.library, name)).catch(() => {})
    } catch { /* ignore invalid url */ }
  }
}
