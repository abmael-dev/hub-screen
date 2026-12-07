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

  primary(): Display {
    return screen.getPrimaryDisplay()
  }

  /**
   * Associa monitores secundários ainda sem tela:
   * 1º reaproveita telas de projeção sem monitor; senão cria uma nova.
   * O monitor principal é o do operador e não é associado automaticamente.
   */
  autoAssign() {
    const primaryId = screen.getPrimaryDisplay().id
    for (const d of screen.getAllDisplays()) {
      if (d.id === primaryId) continue
      const s = this.state.get()
      if (s.screens.some((x) => x.displayId === d.id)) continue
      const { width, height } = physicalSize(d)
      const free = s.screens.find((x) => x.role === 'projection' && x.displayId == null)
      if (free) {
        this.state.dispatch({ type: 'updateScreen', id: free.id, patch: { displayId: d.id, width, height, enabled: true } })
      } else {
        this.state.dispatch({
          type: 'addScreen',
          screen: { name: `Tela ${Math.max(1, s.screens.length)}`, description: d.label || 'Projetor', displayId: d.id, width, height }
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
