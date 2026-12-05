import { useEffect, useState } from 'react'
import { Copy, Minus, Square, X } from 'lucide-react'
import { isElectron } from '@/store/hub'

/** Barra superior nativa customizada (Electron): arrastável + Minimizar, Restaurar/Maximizar e Fechar. */
export function WindowBar() {
  const [maximized, setMaximized] = useState(true)

  useEffect(() => {
    const hub = window.hub
    if (!hub?.windowIsMaximized) return
    void hub.windowIsMaximized().then(setMaximized)
    return hub.onWindowMaximized(setMaximized)
  }, [])

  if (!isElectron) return null

  return (
    <div className="app-drag flex h-8 shrink-0 select-none items-center justify-between border-b border-line/70 bg-bg pl-3">
      <div className="flex items-center gap-2 text-xs text-subtle">
        <img src="./favicon.png" alt="" className="h-4 w-4 rounded-sm object-cover" />
        <span className="font-medium text-muted">Hub Screen</span>
      </div>
      <div className="app-no-drag flex h-full items-center">
        <button
          type="button"
          className="grid h-full w-11 cursor-pointer place-items-center text-muted transition-colors hover:bg-panel2 hover:text-white"
          title="Minimizar"
          aria-label="Minimizar janela"
          onClick={() => void window.hub?.windowMinimize()}
        >
          <Minus size={14} strokeWidth={1.75} />
        </button>
        <button
          type="button"
          className="grid h-full w-11 cursor-pointer place-items-center text-muted transition-colors hover:bg-panel2 hover:text-white"
          title={maximized ? 'Restaurar tamanho' : 'Maximizar'}
          aria-label={maximized ? 'Restaurar tamanho da janela' : 'Maximizar janela'}
          onClick={() => void window.hub?.windowToggleMaximize()}
        >
          {maximized ? <Copy size={12} strokeWidth={1.75} className="-scale-x-100" /> : <Square size={12} strokeWidth={1.75} />}
        </button>
        <button
          type="button"
          className="grid h-full w-11 cursor-pointer place-items-center text-muted transition-colors hover:bg-danger hover:text-white"
          title="Fechar"
          aria-label="Fechar aplicativo"
          onClick={() => void window.hub?.windowClose()}
        >
          <X size={14} strokeWidth={1.75} />
        </button>
      </div>
    </div>
  )
}
