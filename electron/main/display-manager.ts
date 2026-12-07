import { screen, type Display } from 'electron'
import { EventEmitter } from 'node:events'
import type { DisplayInfo } from '../../src/shared/hub-api'
import type { StateService } from './state-service'

/** Detecta monitores/projetores e reage a conexão/desconexão (hotplug). */
export class DisplayManager extends EventEmitter {
  constructor(private state: StateService) {
    super()
  }

  init() {
    const changed = () => this.emit('change', this.list())
    screen.on('display-added', () => { this.autoAssign(); changed() })
    screen.on('display-removed', changed)
    screen.on('display-metrics-changed', changed)
  }

  list(): DisplayInfo[] {
    const primaryId = screen.getPrimaryDisplay().id
    return screen.getAllDisplays().map((d, i) => toInfo(d, i, d.id === primaryId))
  }

  find(id: number | undefined): Display | undefined {
    if (id == null) return undefined
    return screen.getAllDisplays().find((d) => d.id === id)
  }

  isPrimary(id: number | undefined): boolean {
    return id != null && id === screen.getPrimaryDisplay().id
  }

  primary(): Display {
    return screen.getPrimaryDisplay()
  }

  /**
   * Associa monitores detectados ainda sem tela (incluindo o monitor principal,
   * que abrirá sempre como janela flutuante na hora de projetar).
   */
  autoAssign() {
    const primaryId = screen.getPrimaryDisplay().id
    const sorted = [...screen.getAllDisplays()].sort((a, b) => (a.id === primaryId ? -1 : b.id === primaryId ? 1 : 0))
    for (const d of sorted) {
      const s = this.state.get()
      if (s.screens.some((x) => x.displayId === d.id)) continue
      const { width, height } = physicalSize(d)
      const isPrim = d.id === primaryId
      const free = s.screens.find((x) => x.role === 'projection' && x.displayId == null)
      if (free) {
        this.state.dispatch({ type: 'updateScreen', id: free.id, patch: { displayId: d.id, width, height, enabled: true } })
      } else {
        this.state.dispatch({
          type: 'addScreen',
          screen: {
            name: isPrim ? 'Tela principal' : `Tela ${Math.max(1, s.screens.length)}`,
            description: isPrim ? 'Monitor do computador' : (d.label || 'Projetor'),
            displayId: d.id,
            width,
            height
          }
        })
      }
    }
  }
}

function physicalSize(d: Display) {
  return { width: Math.round(d.size.width * d.scaleFactor), height: Math.round(d.size.height * d.scaleFactor) }
}

function toInfo(d: Display, i: number, primary: boolean): DisplayInfo {
  const { width, height } = physicalSize(d)
  return {
    id: d.id,
    label: d.label || `Monitor ${i + 1}`,
    x: d.bounds.x, y: d.bounds.y, width, height,
    scaleFactor: d.scaleFactor,
    primary
  }
}
