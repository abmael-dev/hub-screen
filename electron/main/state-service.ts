import { EventEmitter } from 'node:events'
import {
  applyCommand, createInitialState, toAppState, toPersisted, type AppState, type Command
} from '../../src/shared/engine'
import { hydrateScreens, hydrateSeedLibrary } from '../../src/shared/seed'
import { loadState, saveStateDebounced } from './persistence'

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
    saveStateDebounced(toPersisted(this.state))
    this.emit('change', this.state, prev)
  }
}
