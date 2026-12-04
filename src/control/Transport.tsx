import { Monitor, Pause, Play } from 'lucide-react'
import { useHub } from '@/store/hub'
import { fmtTime, useNow } from '@/components/ui'

export function Transport() {
  const sid = useHub((s) => s.controlledScreenId)
  const screen = useHub((s) => s.screens.find((x) => x.id === sid))
  const live = useHub((s) => s.live[sid])
  const media = useHub((s) => s.library.find((m) => m.id === s.live[sid]?.mediaId))
  const { togglePlay, seek } = useHub.getState()
  const isVideo = media?.kind === 'video'
  const now = useNow(250, !!live?.playing)

  const dur = media?.durationSec ?? 0
  let pos = 0
  if (live && isVideo) {
    pos = live.playing ? (now - live.startedAt) / 1000 : live.pausedAt
    if (dur) pos = media?.loop ? pos % dur : Math.min(pos, dur)
  }

  return (
    <footer className="panel flex items-center gap-4 px-4 py-2.5" aria-label="Controles de reprodução">
      <button
        className="btn btn-primary !h-10 !w-10 shrink-0 !rounded-full !p-0"
        disabled={!isVideo}
        aria-label={live?.playing ? 'Pausar vídeo (Espaço)' : 'Reproduzir vídeo (Espaço)'}
        title={isVideo ? (live?.playing ? 'Pausar (Espaço)' : 'Reproduzir (Espaço)') : 'Selecione uma tela com vídeo no ar'}
        onClick={() => togglePlay(sid)}
      >
        {live?.playing ? <Pause size={17} /> : <Play size={17} className="translate-x-[1px]" />}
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
        className="h-1.5 flex-1 cursor-pointer accent-[#6f5af0] disabled:cursor-not-allowed disabled:opacity-45"
      />
      <span className="w-11 text-xs tabular-nums text-muted">{fmtTime(dur)}</span>
      <span className="flex max-w-60 items-center gap-2 rounded-lg border border-accent/30 bg-accent/15 px-3 py-1.5 text-xs font-semibold text-accent2">
        <Monitor size={14} className="shrink-0" aria-hidden />
        <span className="truncate">
          {screen?.name ?? '—'}{media ? ` · ${media.title}` : ''}
        </span>
      </span>
      <div className="hidden items-center gap-3 text-xs text-muted xl:flex">
        <span><kbd>Espaço</kbd> Play/Pausa</span>
        <span><kbd>←</kbd><kbd>→</kbd> Slide</span>
        <span><kbd>↑</kbd><kbd>↓</kbd> Roteiro</span>
        <span><kbd>1</kbd>–<kbd>9</kbd> Tela</span>
        <span><kbd>B</kbd> Preta</span>
        <span><kbd>Esc</kbd> Limpar</span>
      </div>
    </footer>
  )
}
