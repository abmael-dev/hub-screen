import { useEffect, useRef } from 'react'
import {
  ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Crosshair, Layers,
  Maximize2, Minimize2, Monitor, Move, Pause, Play, Repeat, Volume1, Volume2, VolumeX, ZoomIn
} from 'lucide-react'
import { ALL_SCREENS_ID, useHub } from '@/store/hub'
import { fmtTime, Popover, useNow } from '@/components/ui'

function FramingPad({
  fit,
  zoom,
  panX,
  panY,
  onFit,
  onZoom,
  onPan
}: {
  fit: 'contain' | 'cover'
  zoom: number
  panX: number
  panY: number
  onFit: (f: 'contain' | 'cover') => void
  onZoom: (z: number) => void
  onPan: (p: { panX?: number; panY?: number }) => void
}) {
  const padRef = useRef<HTMLDivElement>(null)
  const moved = panX !== 0 || panY !== 0
  const zoomPct = Math.round(Math.max(1, zoom) * 100)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target?.tagName === 'INPUT' && (target as HTMLInputElement).type !== 'range') return
      const step = e.shiftKey ? 1 : 5
      if (e.key === 'ArrowUp') {
        e.preventDefault(); e.stopPropagation()
        onPan({ panY: panY + step })
      } else if (e.key === 'ArrowDown') {
        e.preventDefault(); e.stopPropagation()
        onPan({ panY: panY - step })
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault(); e.stopPropagation()
        onPan({ panX: panX - step })
      } else if (e.key === 'ArrowRight') {
        e.preventDefault(); e.stopPropagation()
        onPan({ panX: panX + step })
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [panX, panY, onPan])

  const z = fit === 'cover' ? Math.max(1, zoom) : 1
  const boxW = fit === 'cover' ? 100 / z : 72
  const boxH = fit === 'cover' ? 100 / z : 72

  const updateFromPointer = (clientX: number, clientY: number) => {
    const el = padRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const px = (clientX - r.left) / r.width
    const py = (clientY - r.top) / r.height
    const bw = boxW / 100
    const bh = boxH / 100
    const spanX = 1 - bw
    const spanY = 1 - bh
    const nextX = spanX > 0.001
      ? Math.round(((Math.min(1 - bw / 2, Math.max(bw / 2, px)) - bw / 2) / spanX - 0.5) * 100)
      : 0
    const nextY = spanY > 0.001
      ? Math.round((0.5 - (Math.min(1 - bh / 2, Math.max(bh / 2, py)) - bh / 2) / spanY) * 100)
      : 0
    onPan({ panX: nextX, panY: nextY })
  }

  const fmtPct = (v: number) => (v > 0 ? `+${v}%` : `${v}%`)

  return (
    <div className="w-60 space-y-3 p-2.5">
      {/* Modo: Ajustar vs Preencher */}
      <div>
        <div className="mb-1.5 text-[11px] font-semibold text-fg">Enquadramento</div>
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-bg p-1 text-xs">
          <button
            type="button"
            className={`cursor-pointer rounded-md py-1 font-medium transition-colors ${
              fit === 'contain' ? 'bg-accent text-white' : 'text-muted hover:text-white'
            }`}
            onClick={() => onFit('contain')}
          >
            Ajustar
          </button>
          <button
            type="button"
            className={`cursor-pointer rounded-md py-1 font-medium transition-colors ${
              fit === 'cover' ? 'bg-accent text-white' : 'text-muted hover:text-white'
            }`}
            onClick={() => onFit('cover')}
          >
            Preencher
          </button>
        </div>
        <p className="mt-1.5 text-[11px] leading-snug text-muted">
          {fit === 'contain'
            ? 'Mostra o conteúdo inteiro sobre o fundo da tela.'
            : 'Preenche 100% da tela sem exibir o fundo.'}
        </p>
      </div>

      {/* Zoom — exclusivo do modo Preencher (100% a 250%, nunca expõe o fundo) */}
      {fit === 'cover' && (
        <div className="border-t border-line pt-2.5">
          <div className="mb-1.5 flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1 font-semibold text-fg">
              <ZoomIn size={12} strokeWidth={1.75} className="text-accent2" aria-hidden /> Zoom
            </span>
            <div className="flex items-center gap-1.5">
              <span className="tabular-nums text-muted">{zoomPct}%</span>
              {zoomPct > 100 && (
                <button
                  type="button"
                  className="cursor-pointer rounded bg-panel3 px-1.5 py-0.5 text-[10px] font-medium text-muted hover:text-white"
                  onClick={() => onZoom(1)}
                >
                  100%
                </button>
              )}
            </div>
          </div>
          <input
            type="range"
            aria-label="Zoom do conteúdo em Preencher"
            min={100}
            max={250}
            step={5}
            value={zoomPct}
            onChange={(e) => onZoom(Number(e.target.value) / 100)}
            onPointerUp={(e) => e.currentTarget.blur()}
            className="h-1.5 w-full cursor-pointer accent-[var(--color-accent)]"
          />
        </div>
      )}

      {/* Pad interativo 2D (16:9) */}
      <div className="border-t border-line pt-2.5">
        <div className="mb-1.5 flex items-center justify-between text-[11px]">
          <span className="font-semibold text-fg">Mover na tela</span>
          <span className="tabular-nums text-muted">
            X {fmtPct(panX)} · Y {fmtPct(panY)}
          </span>
        </div>

        <div
          ref={padRef}
          role="application"
          aria-label="Área para arrastar a posição do conteúdo na tela"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            updateFromPointer(e.clientX, e.clientY)
          }}
          onPointerMove={(e) => {
            if (e.buttons !== 1) return
            updateFromPointer(e.clientX, e.clientY)
          }}
          className="relative aspect-video w-full cursor-grab select-none overflow-hidden rounded-lg border border-line2 bg-panel3/50 active:cursor-grabbing"
        >
          {/* Guias centrais */}
          <span aria-hidden className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-white/10" />
          <span aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-white/10" />

          {/* Visor azul: em Preencher diminui conforme o Zoom mostrando a área visível exata */}
          {(() => {
            const left = ((50 + panX) / 100) * (100 - boxW)
            const top = ((50 - panY) / 100) * (100 - boxH)
            return (
              <div
                aria-hidden
                className="pointer-events-none absolute rounded-[5px] border-2 border-accent bg-accent/20 shadow-[0_0_0_999px_rgb(9_10_14/0.55)] transition-[width,height] duration-75 ease-out"
                style={{
                  width: `${boxW}%`,
                  height: `${boxH}%`,
                  left: `${left}%`,
                  top: `${top}%`
                }}
              >
                <span className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow" />
              </div>
            )
          })()}
        </div>
        <p className="mt-1 text-[10px] text-subtle">
          {fit === 'cover'
            ? 'O quadrado azul mostra a área visível. Arraste ou use as setas do teclado.'
            : 'Arraste o quadrado azul ou use as setas do teclado para posicionar.'}
        </p>

        {/* Controles direcionais (Cima / Baixo / Esquerda / Direita / Centro) */}
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <div className="grid grid-cols-3 gap-1">
            <span />
            <button
              type="button"
              className="btn btn-icon !h-7 !w-7 !p-0"
              title="Mover para cima"
              aria-label="Mover para cima"
              onClick={() => onPan({ panY: panY + 5 })}
            >
              <ChevronUp size={14} strokeWidth={2} />
            </button>
            <span />
            <button
              type="button"
              className="btn btn-icon !h-7 !w-7 !p-0"
              title="Mover para a esquerda"
              aria-label="Mover para a esquerda"
              onClick={() => onPan({ panX: panX - 5 })}
            >
              <ChevronLeft size={14} strokeWidth={2} />
            </button>
            <button
              type="button"
              className={`btn btn-icon !h-7 !w-7 !p-0 ${moved ? 'text-accent2' : 'text-subtle'}`}
              disabled={!moved}
              title="Centralizar (X 0%, Y 0%)"
              aria-label="Centralizar posição"
              onClick={() => onPan({ panX: 0, panY: 0 })}
            >
              <Crosshair size={12} strokeWidth={2} />
            </button>
            <button
              type="button"
              className="btn btn-icon !h-7 !w-7 !p-0"
              title="Mover para a direita"
              aria-label="Mover para a direita"
              onClick={() => onPan({ panX: panX + 5 })}
            >
              <ChevronRight size={14} strokeWidth={2} />
            </button>
            <span />
            <button
              type="button"
              className="btn btn-icon !h-7 !w-7 !p-0"
              title="Mover para baixo"
              aria-label="Mover para baixo"
              onClick={() => onPan({ panY: panY - 5 })}
            >
              <ChevronDown size={14} strokeWidth={2} />
            </button>
            <span />
          </div>

          <button
            type="button"
            className="btn flex-1 !py-1.5 text-xs"
            disabled={!moved}
            onClick={() => onPan({ panX: 0, panY: 0 })}
          >
            Centralizar
          </button>
        </div>
      </div>
    </div>
  )
}

export function Transport() {
  const sid = useHub((s) => s.controlledScreenId)
  const screens = useHub((s) => s.screens)
  const liveMap = useHub((s) => s.live)
  const library = useHub((s) => s.library)
  const { togglePlay, toggleAudio, setVolume, setFit, setZoom, setPan, toggleLoop, seek } = useHub.getState()

  const isAll = sid === ALL_SCREENS_ID
  const projScreens = screens.filter((x) => x.enabled && x.role === 'projection')
  const screen = isAll
    ? (projScreens.find((x) => !!liveMap[x.id]?.mediaId) ?? projScreens[0])
    : screens.find((x) => x.id === sid)
  const live = screen ? liveMap[screen.id] : undefined
  const media = live?.mediaId ? library.find((m) => m.id === live.mediaId) : undefined

  const isVideo = isAll
    ? projScreens.some((x) => library.find((m) => m.id === liveMap[x.id]?.mediaId)?.kind === 'video')
    : media?.kind === 'video'
  const canTransform = isAll
    ? projScreens.some((x) => !!liveMap[x.id]?.mediaId)
    : !!media && screen?.role === 'projection'

  const fit = live?.fit ?? 'contain'
  const zoom = live?.zoom ?? 1
  const zoomPct = Math.round(Math.max(1, zoom) * 100)
  const panX = live?.panX ?? 0
  const panY = live?.panY ?? 0
  const hasFrameAdjust = fit === 'cover' || panX !== 0 || panY !== 0
  const canLoop = !!media && (media.kind === 'video' || media.kind === 'slide' || media.kind === 'text')
  const rawVolume = live?.volume ?? 1
  const hasAudio = !!live?.audio && rawVolume > 0
  const volume = hasAudio ? rawVolume : 0
  const volumePct = Math.round(volume * 100)
  const VolumeIcon = !isVideo ? Volume2 : !hasAudio ? VolumeX : volume < 0.5 ? Volume1 : Volume2
  const now = useNow(250, !!live?.playing)

  const dur = media?.kind === 'video' ? (media.durationSec ?? 0) : 0
  let pos = 0
  if (live && media?.kind === 'video') {
    pos = live.playing ? (now - live.startedAt) / 1000 : live.pausedAt
    if (dur) pos = media.loop ? pos % dur : Math.min(pos, dur)
  }

  return (
    <footer className="panel flex items-center gap-3 px-4 py-2.5" aria-label="Controles de reprodução">
      <button
        className="btn btn-primary !h-10 !w-10 shrink-0 !rounded-full !p-0"
        disabled={!isVideo}
        aria-label={live?.playing ? 'Pausar vídeo (Espaço)' : 'Reproduzir vídeo (Espaço)'}
        title={isVideo ? (live?.playing ? 'Pausar (Espaço)' : 'Reproduzir (Espaço)') : 'Selecione uma tela com vídeo no ar'}
        onClick={() => togglePlay(sid)}
      >
        {live?.playing ? <Pause size={17} strokeWidth={1.75} /> : <Play size={17} strokeWidth={1.75} className="translate-x-[1px]" />}
      </button>
      <button
        className={`btn btn-icon shrink-0 ${media?.loop ? '!border-accent/50 !bg-accent/20 !text-accent2' : ''}`}
        disabled={!canLoop}
        aria-pressed={!!media?.loop}
        aria-label={media?.loop ? 'Desativar repetição (R)' : 'Ativar repetição (R)'}
        title={canLoop ? (media?.loop ? 'Repetição ligada · clique ou pressione R para desligar' : 'Repetir em loop (R)') : 'Selecione uma tela com vídeo, slide ou texto no ar'}
        onClick={() => { if (media) toggleLoop(media.id) }}
      >
        <Repeat size={16} strokeWidth={1.75} />
      </button>
      <div
        className="group/vol relative shrink-0"
        onWheel={(e) => {
          if (!isVideo) return
          e.preventDefault()
          const delta = e.deltaY < 0 ? 0.05 : -0.05
          setVolume(sid, Math.round(Math.min(1, Math.max(0, volume + delta)) * 100) / 100)
        }}
      >
        {isVideo && (
          <div className="pointer-events-none absolute bottom-full left-1/2 z-30 -translate-x-1/2 translate-y-1 pb-2 opacity-0 transition-all duration-150 group-hover/vol:pointer-events-auto group-hover/vol:translate-y-0 group-hover/vol:opacity-100 group-focus-within/vol:pointer-events-auto group-focus-within/vol:translate-y-0 group-focus-within/vol:opacity-100">
            <div className="flex flex-col items-center gap-2 rounded-xl border border-line2 bg-panel2 px-2.5 py-3 shadow-xl">
              <span className="text-[11px] font-medium tabular-nums text-fg">{volumePct}%</span>
              <input
                type="range"
                aria-label="Volume do vídeo"
                min={0}
                max={100}
                step={1}
                value={volumePct}
                onChange={(e) => setVolume(sid, Number(e.target.value) / 100)}
                className="h-24 w-1.5 cursor-pointer accent-[var(--color-accent)] [direction:rtl] [writing-mode:vertical-lr]"
              />
            </div>
          </div>
        )}
        <button
          className={`btn btn-icon shrink-0 ${isVideo && !hasAudio ? 'btn-danger' : ''}`}
          disabled={!isVideo}
          aria-pressed={isVideo ? hasAudio : false}
          aria-label={hasAudio ? `Desativar som (${volumePct}%, M)` : 'Ativar som (M)'}
          title={isVideo ? (hasAudio ? `Volume: ${volumePct}% · clique ou pressione M para silenciar` : 'Som desativado · clique ou pressione M para ativar') : 'Selecione uma tela com vídeo no ar'}
          onClick={() => toggleAudio(sid)}
        >
          <VolumeIcon size={16} strokeWidth={1.75} />
        </button>
      </div>
      <span className="w-11 text-right text-xs tabular-nums text-muted">{fmtTime(pos)}</span>
      <input
        type="range"
        aria-label="Posição do vídeo"
        min={0}
        max={dur || 1}
        step={0.5}
        value={pos}
        disabled={!isVideo || !dur}
        onChange={(e) => seek(sid, Number(e.target.value))}
        onPointerUp={(e) => e.currentTarget.blur()}
        className="h-1.5 flex-1 cursor-pointer accent-[var(--color-accent)] disabled:cursor-not-allowed disabled:opacity-45"
      />
      <span className="w-11 text-xs tabular-nums text-muted">{fmtTime(dur)}</span>
      {/* Enquadramento + Zoom (em Preencher) + Posição 2D */}
      <Popover
        align="right"
        trigger={(toggle) => (
          <button
            type="button"
            className={`btn shrink-0 !px-2 text-xs ${canTransform && hasFrameAdjust ? '!border-accent/50 !bg-accent/20 !text-accent2' : 'btn-icon'}`}
            disabled={!canTransform}
            aria-haspopup="menu"
            aria-label="Enquadramento, zoom e posição do conteúdo"
            title={canTransform ? 'Ajustar / Preencher, zoom e mover na tela' : 'Selecione uma tela com conteúdo no ar'}
            onClick={toggle}
          >
            {panX !== 0 || panY !== 0 ? (
              <Move size={15} strokeWidth={1.75} />
            ) : fit === 'cover' ? (
              <Minimize2 size={15} strokeWidth={1.75} />
            ) : (
              <Maximize2 size={15} strokeWidth={1.75} />
            )}
            {canTransform && hasFrameAdjust && (
              <span className="hidden tabular-nums sm:inline">
                {fit === 'cover' ? (zoomPct > 100 ? `Preencher · ${zoomPct}%` : 'Preencher') : 'Ajustar'}
              </span>
            )}
          </button>
        )}
      >
        {() => (
          <FramingPad
            fit={fit}
            zoom={zoom}
            panX={panX}
            panY={panY}
            onFit={(f) => setFit(sid, f)}
            onZoom={(z) => setZoom(sid, z)}
            onPan={(p) => setPan(sid, p)}
          />
        )}
      </Popover>
      <span className={`flex max-w-44 items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold xl:max-w-56 ${isAll ? 'border-accent/50 bg-accent/15 text-accent2' : 'border-line2 bg-panel2 text-fg'}`}>
        {isAll ? <Layers size={14} strokeWidth={1.75} className="shrink-0" aria-hidden /> : <Monitor size={14} strokeWidth={1.75} className="shrink-0 text-muted" aria-hidden />}
        <span className="truncate">
          {isAll ? `Todas as telas (${projScreens.length})` : `${screen?.name ?? '—'}${media ? ` · ${media.title}` : ''}`}
        </span>
      </span>
      <div className="hidden items-center gap-2.5 text-xs text-muted 2xl:flex">
        <span><kbd>Espaço</kbd> Play</span>
        <span><kbd>R</kbd> Repetir</span>
        <span><kbd>M</kbd> Som</span>
        <span><kbd>←</kbd><kbd>→</kbd> Slide</span>
        <span><kbd>↑</kbd><kbd>↓</kbd> Roteiro</span>
        <span><kbd>0</kbd> Todas</span>
        <span><kbd>B</kbd> Preta</span>
        <span><kbd>Esc</kbd> Limpar</span>
      </div>
    </footer>
  )
}
