import { Monitor, Pause, Play, Repeat, Volume1, Volume2, VolumeX } from 'lucide-react'
import { useHub } from '@/store/hub'
import { fmtTime, useNow } from '@/components/ui'

export function Transport() {
  const sid = useHub((s) => s.controlledScreenId)
  const screen = useHub((s) => s.screens.find((x) => x.id === sid))
  const live = useHub((s) => s.live[sid])
  const media = useHub((s) => s.library.find((m) => m.id === s.live[sid]?.mediaId))
  const { togglePlay, toggleAudio, setVolume, toggleLoop, seek } = useHub.getState()
  const isVideo = media?.kind === 'video'
  const canLoop = !!media && (media.kind === 'video' || media.kind === 'slide' || media.kind === 'text')
  const rawVolume = live?.volume ?? 1
  const hasAudio = !!live?.audio && rawVolume > 0
  const volume = hasAudio ? rawVolume : 0
  const volumePct = Math.round(volume * 100)
  const VolumeIcon = !isVideo ? Volume2 : !hasAudio ? VolumeX : volume < 0.5 ? Volume1 : Volume2
  const now = useNow(250, !!live?.playing)

  const dur = media?.durationSec ?? 0
  let pos = 0
  if (live && isVideo) {
    pos = live.playing ? (now - live.startedAt) / 1000 : live.pausedAt
    if (dur) pos = media?.loop ? pos % dur : Math.min(pos, dur)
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
        className="h-1.5 flex-1 cursor-pointer accent-[var(--color-accent)] disabled:cursor-not-allowed disabled:opacity-45"
      />
      <span className="w-11 text-xs tabular-nums text-muted">{fmtTime(dur)}</span>
      <span className="flex max-w-44 items-center gap-2 rounded-lg border border-line2 bg-panel2 px-3 py-1.5 text-xs font-semibold text-fg xl:max-w-56">
        <Monitor size={14} strokeWidth={1.75} className="shrink-0 text-muted" aria-hidden />
        <span className="truncate">
          {screen?.name ?? '—'}{media ? ` · ${media.title}` : ''}
        </span>
      </span>
      <div className="hidden items-center gap-2.5 text-xs text-muted 2xl:flex">
        <span><kbd>Espaço</kbd> Play</span>
        <span><kbd>R</kbd> Repetir</span>
        <span><kbd>M</kbd> Som</span>
        <span><kbd>←</kbd><kbd>→</kbd> Slide</span>
        <span><kbd>↑</kbd><kbd>↓</kbd> Roteiro</span>
        <span><kbd>WASD</kbd> Tela</span>
        <span><kbd>B</kbd> Preta</span>
        <span><kbd>Esc</kbd> Limpar</span>
      </div>
    </footer>
  )
}
