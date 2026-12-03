import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@/styles/globals.css'
import type { AppState } from '@/shared/engine'
import { subscribeOutput } from '@/store/hub'
import { ScreenView } from '@/components/ScreenView'

function OutputApp() {
  const screenId = new URLSearchParams(location.search).get('screen') ?? ''
  const [state, setState] = useState<AppState | null>(null)
  useEffect(() => subscribeOutput(setState), [])

  const screen = state?.screens.find((s) => s.id === screenId)
  if (!state || !screen) {
    return <div className="grid h-screen w-screen place-items-center bg-black text-sm text-white/40">Aguardando o Hub Screen… ({screenId})</div>
  }
  return (
    <div className="h-screen w-screen" onDoubleClick={() => { if (!window.hub) void document.documentElement.requestFullscreen?.() }}>
      <ScreenView screen={screen} live={state.live[screenId]} library={state.library} globalBlackout={state.globalBlackout} />
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><OutputApp /></StrictMode>)
