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
    <footer className="panel flex items-center gap-4 px-4 py-3">
      <button className="btn btn-primary !h-11 !w-11 !rounded-full !p-0" disabled={!isVideo} onClick={() => togglePlay(sid)}>
        {live?.playing ? <Pause size={18} /> : <Play size={18} />}
      </button>
      <span className="w-12 text-xs tabular-nums text-white/60">{fmtTime(pos)}</span>
      <input type="range" min={0} max={dur || 1} step={0.5} value={pos} disabled={!isVideo || !dur}
        onChange={(e) => seek(sid, Number(e.target.value))} className="h-1.5 flex-1 accent-[#6f5af0]" />
      <span className="w-12 text-xs tabular-nums text-white/60">{fmtTime(dur)}</span>
      <span className="flex items-center gap-2 rounded-lg bg-accent/20 px-3 py-1.5 text-xs font-semibold text-accent2">
        <Monitor size={14} /> Controlando: {screen?.name ?? '—'}
      </span>
      <div className="hidden items-center gap-3 text-xs text-white/50 xl:flex">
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
