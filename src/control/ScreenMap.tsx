import { useState } from 'react'
import { Eraser, ExternalLink, ImageIcon, ChevronLeft, ChevronRight, MonitorOff, Download } from 'lucide-react'
import type { ScreenConfig, ScreenTarget } from '@/shared/types'
import { BACKGROUND_PRESETS } from '@/shared/seed'
import { resolveTarget, targetLabel, useHub } from '@/store/hub'
import { ScreenView } from '@/components/ScreenView'
import { Popover } from '@/components/ui'

const MEDIA_MIME = 'application/hub-media'

function openOutput(id: string) {
  useHub.getState().openOutput(id)
}

function DropZone({ label, target, small }: { label: string; target: ScreenTarget; small?: boolean }) {
  const send = useHub((s) => s.send)
  const [over, setOver] = useState(false)
  return (
    <div
      onDragOver={(e) => { if (e.dataTransfer.types.includes(MEDIA_MIME)) { e.preventDefault(); setOver(true) } }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault(); setOver(false)
        const id = e.dataTransfer.getData(MEDIA_MIME)
        if (id) send(id, target)
      }}
      className={`flex items-center justify-center gap-2 rounded-lg border border-dashed text-xs transition ${small ? 'px-3 py-1.5' : 'py-2.5'} ${over ? 'border-accent bg-accent/20 text-white' : 'border-line text-white/40'}`}
    >
      <Download size={13} /> {label}
    </div>
  )
}

function BackgroundMenu({ screen }: { screen: ScreenConfig }) {
  const setBackground = useHub((s) => s.setBackground)
  const setBackgroundFile = useHub((s) => s.setBackgroundFile)
  return (
    <Popover align="left" trigger={(t) => <button className="btn flex-1" onClick={t} title="Fundo de espera desta tela"><ImageIcon size={14} /> Fundo</button>}>
      {(close) => (
        <div className="w-56 p-1">
          <div className="px-1 pb-2 text-[11px] uppercase tracking-wide text-white/40">Fundo de espera · {screen.name}</div>
          <div className="grid grid-cols-3 gap-2">
            {BACKGROUND_PRESETS.map((p) => (
              <button key={p.name} title={p.name} onClick={() => { setBackground(screen.id, p.bg); close() }}
                className="aspect-video overflow-hidden rounded-md border border-line hover:border-accent"
                style={p.bg.type === 'logo' ? { background: 'center / cover url(./logo.png)' } : { background: p.bg.value }} />
            ))}
          </div>
          <label className="btn mt-2 w-full">
            Usar imagem…
            <input type="file" accept="image/*" hidden onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) { void setBackgroundFile(screen.id, f); close() }
            }} />
          </label>
        </div>
      )}
    </Popover>
  )
}

function ScreenCard({ screen }: { screen: ScreenConfig }) {
  const live = useHub((s) => s.live[screen.id])
  const library = useHub((s) => s.library)
  const globalBlackout = useHub((s) => s.globalBlackout)
  const selected = useHub((s) => s.controlledScreenId === screen.id)
  const { select, toggleBlackout, clear, step } = useHub.getState()
  const media = library.find((m) => m.id === live?.mediaId)
  const len = media?.pages?.length ?? media?.texts?.length ?? 0

  const status = !screen.enabled ? 'off' : live?.blackout || globalBlackout ? 'black' : media ? 'live' : 'idle'

  return (
    <div onClick={() => select(screen.id)}
      className={`panel cursor-pointer p-3 transition ${selected ? 'border-accent ring-1 ring-accent' : status === 'live' ? 'border-live/50' : ''} ${!screen.enabled ? 'opacity-50' : ''}`}>
      <div className="relative aspect-video overflow-hidden rounded-lg bg-black">
        <ScreenView screen={screen} live={live} library={library} globalBlackout={globalBlackout} preview />
        {len > 1 && live && (
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/70 to-transparent p-1.5">
            <button className="btn !p-1" onClick={(e) => { e.stopPropagation(); step(screen.id, -1) }}><ChevronLeft size={14} /></button>
            <span className="text-xs">{live.index + 1} / {len}</span>
            <button className="btn !p-1" onClick={(e) => { e.stopPropagation(); step(screen.id, 1) }}><ChevronRight size={14} /></button>
          </div>
        )}
      </div>

      <div className="mt-2.5 flex items-start justify-between">
        <div>
          <div className="font-semibold">{screen.name}</div>
          <div className="text-xs text-white/45">{screen.description} · {screen.width}x{screen.height}</div>
        </div>
        <button className="btn !p-1.5" title="Abrir janela de saída" onClick={(e) => { e.stopPropagation(); openOutput(screen.id) }}><ExternalLink size={14} /></button>
      </div>
      {media && <div className="mt-1 truncate text-xs text-accent2">▶ {media.title}</div>}

      <div className="mt-2.5 flex gap-2" onClick={(e) => e.stopPropagation()}>
        <button className={`btn btn-danger flex-1 ${live?.blackout ? 'on' : ''}`} onClick={() => toggleBlackout(screen.id)}><MonitorOff size={14} /> Tela preta</button>
        <button className="btn flex-1" onClick={() => clear({ type: 'screen', screenId: screen.id })}><Eraser size={14} /> Limpar</button>
        <BackgroundMenu screen={screen} />
      </div>
      <div className="mt-2.5" onClick={(e) => e.stopPropagation()}>
        <DropZone label={`Solte aqui para exibir na ${screen.name}`} target={{ type: 'screen', screenId: screen.id }} />
      </div>
    </div>
  )
}

export function ScreenMap() {
  const screens = useHub((s) => s.screens)
  const groups = useHub((s) => s.groups)
  const defaultTarget = useHub((s) => s.defaultTarget)
  const setDefaultTarget = useHub((s) => s.setDefaultTarget)
  const clear = useHub((s) => s.clear)
  const live = useHub((s) => s.live)

  const shared = { screens, groups }
  const liveCount = Object.entries(live).filter(([id, l]) => l.mediaId && screens.some((s) => s.id === id)).length
  const isDefault = (t: ScreenTarget) => JSON.stringify(t) === JSON.stringify(defaultTarget)
  const options: { label: string; target: ScreenTarget }[] = [
    { label: 'Todas', target: { type: 'all' } },
    ...groups.map((g) => ({ label: g.name, target: { type: 'group', groupId: g.id } as ScreenTarget })),
    ...screens.filter((s) => s.role === 'projection').map((s) => ({ label: s.name, target: { type: 'screen', screenId: s.id } as ScreenTarget }))
  ]

  return (
    <section className="flex min-h-0 flex-col">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h2 className="mr-2 text-lg font-semibold">Mapa de telas</h2>
        <span className="text-xs text-white/40">Destino padrão:</span>
        {options.map((o) => (
          <button key={o.label + JSON.stringify(o.target)} className={`chip ${isDefault(o.target) ? 'on' : ''}`} onClick={() => setDefaultTarget(o.target)}>{o.label}</button>
        ))}
        <span className="ml-auto text-xs text-white/40">{liveCount} de {screens.length} saídas com conteúdo</span>
      </div>

      <div className="mb-3 flex flex-wrap gap-2">
        <div className="w-56"><DropZone small label="Solte para TODAS as telas" target={{ type: 'all' }} /></div>
        {groups.map((g) => <div key={g.id} className="w-56"><DropZone small label={`Grupo · ${g.name}`} target={{ type: 'group', groupId: g.id }} /></div>)}
        <button className="btn ml-auto" onClick={() => clear({ type: 'all' })}><Eraser size={14} /> Limpar todas ({targetLabel(shared, { type: 'all' })})</button>
      </div>

      <div className="grid min-h-0 flex-1 auto-rows-min content-start gap-4 overflow-auto pr-1" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))' }}>
        {screens.map((s) => <ScreenCard key={s.id} screen={s} />)}
      </div>
      <p className="mt-1 text-xs text-white/30">{resolveTarget(shared, defaultTarget).length} tela(s) no destino padrão</p>
    </section>
  )
}
