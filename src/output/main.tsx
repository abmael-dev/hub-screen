import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import '@/styles/globals.css'
import { ALL_SCREENS_ID, type AppState } from '@/shared/engine'
import { sendOutputCommand, subscribeOutput } from '@/store/hub'
import { ScreenView } from '@/components/ScreenView'

function OutputApp() {
  const screenId = new URLSearchParams(location.search).get('screen') ?? ''
  const [state, setState] = useState<AppState | null>(null)
  useEffect(() => subscribeOutput(setState), [])

  useEffect(() => {
    if (!state) return
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const proj = state.screens.filter((s) => s.enabled && s.role === 'projection')
      const controlled = state.controlledScreenId
      const targetId =
        controlled === ALL_SCREENS_ID || proj.some((s) => s.id === controlled)
          ? controlled
          : (proj.find((s) => !!state.live[s.id]?.mediaId)?.id ?? proj[0]?.id ?? '')
      if (!targetId) return

      const key = e.key.toLowerCase()
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault()
        sendOutputCommand({ type: 'step', screenId: targetId, delta: 1 })
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault()
        sendOutputCommand({ type: 'step', screenId: targetId, delta: -1 })
      } else if (e.key === ' ') {
        e.preventDefault()
        sendOutputCommand({ type: 'togglePlay', screenId: targetId })
      } else if (e.key === 'ArrowDown') {
        e.preventDefault()
        sendOutputCommand({ type: 'nextRundown' })
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        sendOutputCommand({ type: 'prevRundown' })
      } else if (key === 'b') {
        e.preventDefault()
        if (e.shiftKey) sendOutputCommand({ type: 'setGlobalBlackout', on: !state.globalBlackout })
        else sendOutputCommand({ type: 'toggleBlackout', screenId: targetId })
      } else if (e.key === 'Escape' && window.hub) {
        e.preventDefault()
        void window.hub.windowClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [state])

  const screen = state?.screens.find((s) => s.id === screenId)
  if (!state || !screen) {
    return <div className="grid h-screen w-screen place-items-center bg-black text-sm text-white/40">Aguardando o Hub Screen… ({screenId})</div>
  }
  return (
    <div
      className={`h-screen w-screen ${screen.role === 'stage' ? 'cursor-default' : ''}`}
      onDoubleClick={() => { if (!window.hub) void document.documentElement.requestFullscreen?.() }}
    >
      <ScreenView
        screen={screen}
        live={state.live[screenId]}
        library={state.library}
        globalBlackout={state.globalBlackout}
        stageContext={{
          screens: state.screens,
          liveMap: state.live,
          controlledScreenId: state.controlledScreenId,
          rundown: state.rundown,
          cursor: state.cursor,
          projectName: state.projectName
        }}
      />
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><OutputApp /></StrictMode>)
