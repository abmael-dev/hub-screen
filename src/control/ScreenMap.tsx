import { useEffect, useRef, useState } from 'react'
import { Eraser, ExternalLink, FileText, Film, ImageIcon, ChevronLeft, ChevronRight, Layers, MonitorOff, MonitorUp, Palette, Presentation, Repeat, Volume1, Volume2, VolumeX } from 'lucide-react'
import type { ScreenConfig, ScreenTarget } from '@/shared/types'
import { BACKGROUND_PRESETS } from '@/shared/seed'
import { ALL_SCREENS_ID, resolveTarget, targetLabel, useHub } from '@/store/hub'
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
      className={`flex min-w-0 items-center justify-center gap-1.5 rounded-lg border border-dashed text-xs transition-[border-color,background-color,color,transform] duration-150 ease-out ${small ? 'px-2.5 py-1.5' : 'py-2.5'} ${over ? 'scale-[1.01] border-accent2 bg-accent/20 text-white' : 'border-line2 text-subtle'}`}
    >
      <MonitorUp size={13} strokeWidth={1.75} className="shrink-0" aria-hidden />
      <span className="truncate">{label}</span>
    </div>
  )
}

function BackgroundMenu({ screen }: { screen: ScreenConfig }) {
  const setBackground = useHub((s) => s.setBackground)
  const setBackgroundFile = useHub((s) => s.setBackgroundFile)
  return (
    <Popover align="right" className="min-w-0" trigger={(t) => <button className="btn w-full min-w-0 !px-2 text-xs" onClick={t} aria-haspopup="menu" title="Fundo de espera desta tela"><Palette size={13} strokeWidth={1.75} className="shrink-0" /> <span className="truncate">Fundo</span></button>}>
      {(close) => (
        <div className="w-60 p-1">
          <div className="menu-label !px-1">Fundo de espera · {screen.name}</div>
          <div className="grid grid-cols-3 gap-2">
            {BACKGROUND_PRESETS.map((p) => {
              const active = screen.background.type === p.bg.type && screen.background.value === p.bg.value
              return (
                <button key={p.name} title={p.name} aria-label={p.name} aria-pressed={active} onClick={() => { setBackground(screen.id, p.bg); close() }}
                  className={`aspect-video overflow-hidden rounded-md border transition-colors ${active ? 'border-accent2 ring-1 ring-accent2' : 'border-line2 hover:border-accent2'}`}
                  style={p.bg.type === 'logo' ? { background: '#000 center / 55% no-repeat url(./logo.png)' } : { background: p.bg.value }} />
              )
            })}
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
  const liveMap = useHub((s) => s.live)
  const screens = useHub((s) => s.screens)
  const rundown = useHub((s) => s.rundown)
  const cursor = useHub((s) => s.cursor)
  const projectName = useHub((s) => s.projectName)
  const controlledScreenId = useHub((s) => s.controlledScreenId)
  const library = useHub((s) => s.library)
  const globalBlackout = useHub((s) => s.globalBlackout)
  const isStage = screen.role === 'stage'
  const selected = controlledScreenId === screen.id || (controlledScreenId === ALL_SCREENS_ID && !isStage && screen.enabled)
  const { select, send, toggleBlackout, toggleAudio, setVolume, clear, step } = useHub.getState()
  const media = !isStage ? library.find((m) => m.id === live?.mediaId) : undefined
  const len = media?.pages?.length ?? media?.texts?.length ?? 0

  const [dragOver, setDragOver] = useState(false)
  const [justDropped, setJustDropped] = useState(false)
  const dragDepth = useRef(0)
  const dropTimer = useRef<number | null>(null)

  useEffect(() => () => { if (dropTimer.current) window.clearTimeout(dropTimer.current) }, [])

  const isMediaDrag = (e: React.DragEvent) => !isStage && e.dataTransfer.types.includes(MEDIA_MIME)

  const handleDragEnter = (e: React.DragEvent) => {
    if (!isMediaDrag(e)) return
    e.preventDefault()
    dragDepth.current += 1
    setDragOver(true)
  }

  const handleDragOver = (e: React.DragEvent) => {
    if (!isMediaDrag(e)) return
    e.preventDefault()
    e.dataTransfer.dropEffect = 'copy'
  }

  const handleDragLeave = (e: React.DragEvent) => {
    if (!isMediaDrag(e)) return
    dragDepth.current = Math.max(0, dragDepth.current - 1)
    if (dragDepth.current === 0) setDragOver(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    if (!isMediaDrag(e)) return
    e.preventDefault()
    dragDepth.current = 0
    setDragOver(false)
    const id = e.dataTransfer.getData(MEDIA_MIME)
    if (!id) return
    send(id, { type: 'screen', screenId: screen.id })
    setJustDropped(false)
    requestAnimationFrame(() => {
      setJustDropped(true)
      if (dropTimer.current) window.clearTimeout(dropTimer.current)
      dropTimer.current = window.setTimeout(() => setJustDropped(false), 450)
    })
  }

  const status = !screen.enabled ? 'off' : live?.blackout || globalBlackout ? 'black' : isStage ? 'stage' : media ? 'live' : 'idle'
  const badge = {
    live: { label: 'Ao vivo', cls: 'bg-live text-[#06240f]' },
    stage: { label: 'Retorno (palco)', cls: 'bg-accent text-white' },
    black: { label: 'Tela preta', cls: 'bg-danger text-white' },
    idle: { label: 'Fundo de espera', cls: 'bg-black/65 text-white/85' },
    off: { label: 'Desativada', cls: 'bg-black/65 text-white/70' }
  }[status]

  return (
    <div
      data-screen-card={screen.id}
      onClick={() => { if (!isStage) select(screen.id) }}
      onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) { e.preventDefault(); if (!isStage) select(screen.id) } }}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      tabIndex={0}
      aria-label={`${screen.name}: ${badge.label}${selected ? ', controlando' : ''}`}
      className={`panel relative cursor-pointer p-3 outline-none transition-[border-color,box-shadow,background-color] duration-200 ease-out focus-visible:ring-2 focus-visible:ring-accent2 ${
        dragOver
          ? '!border-accent2 bg-panel2/80 ring-2 ring-accent/45 shadow-[0_14px_34px_-14px_rgb(106_88_219/0.55)]'
          : selected
            ? 'border-accent/65 ring-1 ring-accent/30'
            : status === 'live'
              ? 'border-live/45'
              : status === 'black'
                ? 'border-danger/45'
                : 'hover:border-line2'
      } ${!screen.enabled ? 'opacity-55' : ''}`}>
      {justDropped && (
        <span className="anim-drop-confirm pointer-events-none absolute inset-0 rounded-[inherit]" aria-hidden />
      )}
      <div className="relative aspect-video overflow-hidden rounded-lg bg-black">
        <div className={`h-full w-full ${justDropped ? 'anim-drop-land' : ''}`}>
          <ScreenView
            screen={screen}
            live={live}
            library={library}
            globalBlackout={globalBlackout}
            preview
            stageContext={isStage ? { screens, liveMap, controlledScreenId, rundown, cursor, projectName } : undefined}
          />
        </div>
        <div className="absolute left-2 top-2 flex items-center gap-1.5">
          <span className={`flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-semibold ${badge.cls}`}>
            {status === 'live' && <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#06240f]" aria-hidden />}
            {badge.label}
          </span>
          {selected && <span className="rounded-md border border-white/20 bg-black/65 px-2 py-0.5 text-[11px] font-semibold text-white">Controlando</span>}
        </div>
        {len > 1 && live && !dragOver && (
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/75 to-transparent p-1.5">
            <button className="btn btn-icon !bg-black/50 hover:!bg-black/70" aria-label="Slide anterior" onClick={(e) => { e.stopPropagation(); step(screen.id, -1) }}><ChevronLeft size={14} /></button>
            <span className="text-xs font-semibold tabular-nums">{live.index + 1} / {len}</span>
            <button className="btn btn-icon !bg-black/50 hover:!bg-black/70" aria-label="Próximo slide" onClick={(e) => { e.stopPropagation(); step(screen.id, 1) }}><ChevronRight size={14} /></button>
          </div>
        )}
        {dragOver && (
          <div className="anim-drop-overlay pointer-events-none absolute inset-0 grid place-items-center bg-bg/60 p-3 backdrop-blur-[3px]">
            <div className="flex flex-col items-center gap-1.5 rounded-xl border border-dashed border-accent2/80 bg-accent/15 px-5 py-3 text-center">
              <MonitorUp size={20} strokeWidth={1.75} className="text-accent2" aria-hidden />
              <span className="text-xs font-semibold text-white">Soltar para exibir na {screen.name}</span>
            </div>
          </div>
        )}
      </div>

      <div className="mt-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate font-semibold">{screen.name}</div>
          <div className="truncate text-xs text-muted">{screen.description} · <span className="tabular-nums">{screen.width}×{screen.height}</span></div>
        </div>
        <button className="btn btn-ghost btn-icon" title="Abrir janela de saída" aria-label={`Abrir janela de saída da ${screen.name}`} onClick={(e) => { e.stopPropagation(); openOutput(screen.id) }}><ExternalLink size={14} /></button>
      </div>
      <div className="mt-1 flex h-5 items-center gap-1.5 text-xs">
        {media
          ? (() => {
              const KindIcon = media.kind === 'video' ? Film : media.kind === 'image' ? ImageIcon : media.kind === 'slide' ? Presentation : FileText
              return (
                <>
                  <KindIcon size={12} strokeWidth={1.75} className="shrink-0 text-accent2" aria-hidden />
                  <span className="truncate text-fg">{media.title}</span>
                  {media.loop && <Repeat size={11} strokeWidth={2} className="shrink-0 text-accent2" aria-label="Em repetição" />}
                  {media.kind === 'video' && (() => {
                    const rawVol = live?.volume ?? 1
                    const hasAudio = !!live?.audio && rawVol > 0
                    const vol = hasAudio ? rawVol : 0
                    const pct = Math.round(vol * 100)
                    const VolIcon = !hasAudio ? VolumeX : vol < 0.5 ? Volume1 : Volume2
                    return (
                      <div
                        className="group/vol relative ml-auto shrink-0"
                        onClick={(e) => e.stopPropagation()}
                        onWheel={(e) => {
                          e.preventDefault()
                          const delta = e.deltaY < 0 ? 0.05 : -0.05
                          setVolume(screen.id, Math.round(Math.min(1, Math.max(0, vol + delta)) * 100) / 100)
                        }}
                      >
                        <div className="pointer-events-none absolute bottom-full right-0 z-30 translate-y-1 pb-2 opacity-0 transition-all duration-150 group-hover/vol:pointer-events-auto group-hover/vol:translate-y-0 group-hover/vol:opacity-100 group-focus-within/vol:pointer-events-auto group-focus-within/vol:translate-y-0 group-focus-within/vol:opacity-100">
                          <div className="flex flex-col items-center gap-2 rounded-xl border border-line2 bg-panel2 px-2.5 py-3 shadow-xl">
                            <span className="text-[11px] font-medium tabular-nums text-fg">{pct}%</span>
                            <input
                              type="range"
                              aria-label={`Volume da ${screen.name}`}
                              min={0}
                              max={100}
                              step={1}
                              value={pct}
                              onChange={(e) => setVolume(screen.id, Number(e.target.value) / 100)}
                              className="h-24 w-1.5 cursor-pointer accent-[var(--color-accent)] [direction:rtl] [writing-mode:vertical-lr]"
                            />
                          </div>
                        </div>
                        <button
                          type="button"
                          className={`inline-flex h-5 shrink-0 cursor-pointer items-center justify-center gap-1 rounded px-1.5 text-[11px] leading-none transition-colors ${
                            hasAudio ? 'text-muted hover:bg-panel3 hover:text-white' : 'bg-danger/15 text-[#f48b95] hover:bg-danger/25'
                          }`}
                          aria-pressed={hasAudio}
                          title={hasAudio ? `Volume: ${pct}% · clique para silenciar` : 'Ativar som nesta tela'}
                          onClick={() => toggleAudio(screen.id)}
                        >
                          <VolIcon size={12} strokeWidth={1.75} className="block shrink-0" />
                          <span className="leading-none">{hasAudio ? (pct < 100 ? `${pct}%` : 'Som') : 'Mudo'}</span>
                        </button>
                      </div>
                    )
                  })()}
                </>
              )
            })()
          : isStage
            ? <span className="text-muted">Espelha slide atual + próximo + relógio</span>
            : <span className="text-subtle">Sem conteúdo no ar</span>}
      </div>

      <div className={`mt-2.5 grid gap-1.5 xl:mt-3 ${isStage ? 'grid-cols-2' : 'grid-cols-3'}`} onClick={(e) => e.stopPropagation()}>
        <button className={`btn btn-danger w-full min-w-0 !px-2 text-xs ${live?.blackout ? 'on' : ''}`} aria-pressed={!!live?.blackout} title="Tela preta (B)" onClick={() => toggleBlackout(screen.id)}><MonitorOff size={13} strokeWidth={1.75} className="shrink-0" /> <span className="truncate">Tela preta</span></button>
        {isStage ? (
          <button className="btn w-full min-w-0 !px-2 text-xs" onClick={() => openOutput(screen.id)}><ExternalLink size={13} strokeWidth={1.75} className="shrink-0" /> <span className="truncate">Abrir retorno</span></button>
        ) : (
          <>
            <button className="btn w-full min-w-0 !px-2 text-xs" title="Voltar ao fundo de espera (Esc)" disabled={!media} onClick={() => clear({ type: 'screen', screenId: screen.id })}><Eraser size={13} strokeWidth={1.75} className="shrink-0" /> <span className="truncate">Limpar</span></button>
            <BackgroundMenu screen={screen} />
          </>
        )}
      </div>
    </div>
  )
}

export function ScreenMap() {
  const screens = useHub((s) => s.screens)
  const groups = useHub((s) => s.groups)
  const defaultTarget = useHub((s) => s.defaultTarget)
  const setDefaultTarget = useHub((s) => s.setDefaultTarget)
  const controlledScreenId = useHub((s) => s.controlledScreenId)
  const select = useHub((s) => s.select)
  const clear = useHub((s) => s.clear)
  const live = useHub((s) => s.live)

  const shared = { screens, groups }
  const controllingAll = controlledScreenId === ALL_SCREENS_ID
  const liveCount = Object.entries(live).filter(([id, l]) => l.mediaId && screens.some((s) => s.id === id)).length
  const toggleControlAll = () => {
    if (controllingAll) {
      const first = screens.find((s) => s.enabled && s.role === 'projection') ?? screens[0]
      if (first) select(first.id)
    } else {
      select(ALL_SCREENS_ID)
    }
  }
  const isDefault = (t: ScreenTarget) => JSON.stringify(t) === JSON.stringify(defaultTarget)
  const options: { label: string; target: ScreenTarget }[] = [
    { label: 'Todas', target: { type: 'all' } },
    ...groups.map((g) => ({ label: g.name, target: { type: 'group', groupId: g.id } as ScreenTarget })),
    ...screens.filter((s) => s.role === 'projection').map((s) => ({ label: s.name, target: { type: 'screen', screenId: s.id } as ScreenTarget }))
  ]

  return (
    <section className="flex min-h-0 flex-col" aria-label="Mapa de telas">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <h2 className="text-lg font-semibold">Mapa de telas</h2>
          <button
            type="button"
            className={`btn !px-2.5 !py-1 text-xs ${controllingAll ? 'btn-primary' : ''}`}
            aria-pressed={controllingAll}
            title="Controlar todas as telas de projeção ao mesmo tempo (tecla 0)"
            onClick={toggleControlAll}
          >
            <Layers size={13} strokeWidth={1.75} /> {controllingAll ? 'Controlando todas' : 'Controlar todas'}
          </button>
        </div>
        <span className="flex shrink-0 items-center gap-1.5 text-xs text-muted">
          <span className={`h-2 w-2 rounded-full ${liveCount ? 'bg-live' : 'bg-line2'}`} aria-hidden />
          <span className="tabular-nums">{liveCount} de {screens.length}</span> com conteúdo no ar
        </span>
      </div>

      <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
        <span className="mr-0.5 text-xs text-muted" id="default-target-label">Destino padrão</span>
        <div className="flex flex-wrap gap-1.5" role="group" aria-labelledby="default-target-label">
          {options.map((o) => (
            <button key={o.label + JSON.stringify(o.target)} aria-pressed={isDefault(o.target)} className={`chip ${isDefault(o.target) ? 'on' : ''}`} onClick={() => setDefaultTarget(o.target)}>{o.label}</button>
          ))}
        </div>
      </div>

      <div className="mb-2.5 flex flex-wrap items-center gap-2 xl:mb-3">
        <div className="min-w-[155px] flex-1 max-w-[230px]"><DropZone small label="Solte para todas as telas" target={{ type: 'all' }} /></div>
        {groups.map((g) => <div key={g.id} className="min-w-[155px] flex-1 max-w-[230px]"><DropZone small label={`Grupo · ${g.name}`} target={{ type: 'group', groupId: g.id }} /></div>)}
        <button className="btn ml-auto shrink-0 !px-2.5 text-xs" disabled={!liveCount} title="Shift+Esc" onClick={() => clear({ type: 'all' })}><Eraser size={13} /> Limpar todas</button>
      </div>

      <div className="grid min-h-0 flex-1 auto-rows-min content-start gap-3 overflow-auto p-0.5 pr-1 xl:gap-4" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(250px,1fr))' }}>
        {screens.map((s) => <ScreenCard key={s.id} screen={s} />)}
      </div>
      <p className="mt-1.5 text-xs text-subtle">{resolveTarget(shared, defaultTarget).length} tela(s) no destino padrão ({targetLabel(shared, defaultTarget)})</p>
    </section>
  )
}
