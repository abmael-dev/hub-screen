import { Monitor, Pause, Play, Repeat, Volume2, VolumeX } from 'lucide-react'
import { useHub } from '@/store/hub'
import { fmtTime, useNow } from '@/components/ui'

export function Transport() {
  const sid = useHub((s) => s.controlledScreenId)
  const screen = useHub((s) => s.screens.find((x) => x.id === sid))
  const live = useHub((s) => s.live[sid])
  const media = useHub((s) => s.library.find((m) => m.id === s.live[sid]?.mediaId))
  const { togglePlay, toggleAudio, toggleLoop, seek } = useHub.getState()
  const isVideo = media?.kind === 'video'
  const canLoop = !!media && (media.kind === 'video' || media.kind === 'slide' || media.kind === 'text')
  const hasAudio = !!live?.audio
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
      <button
        className={`btn btn-icon shrink-0 ${isVideo && !hasAudio ? 'btn-danger' : ''}`}
        disabled={!isVideo}
        aria-pressed={isVideo ? hasAudio : false}
        aria-label={hasAudio ? 'Desativar som (M)' : 'Ativar som (M)'}
        title={isVideo ? (hasAudio ? 'Som ativado · clique ou pressione M para silenciar' : 'Som desativado · clique ou pressione M para ativar') : 'Selecione uma tela com vídeo no ar'}
        onClick={() => toggleAudio(sid)}
      >
        {hasAudio || !isVideo ? <Volume2 size={16} strokeWidth={1.75} /> : <VolumeX size={16} strokeWidth={1.75} />}
      </button>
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
