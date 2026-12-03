import { useState } from 'react'
import { SkipBack, SkipForward, Trash2 } from 'lucide-react'
import { useHub } from '@/store/hub'
import { TargetSelect } from '@/components/ui'

export function Rundown() {
  const rundown = useHub((s) => s.rundown)
  const cursor = useHub((s) => s.cursor)
  const library = useHub((s) => s.library)
  const { goRundown, nextRundown, prevRundown, setRundownTarget, removeFromRundown, moveRundown, addToRundown } = useHub.getState()
  const [dragIdx, setDragIdx] = useState<number | null>(null)
  const [overIdx, setOverIdx] = useState<number | null>(null)

  const onDrop = (to: number, e: React.DragEvent) => {
    e.preventDefault()
    const mediaId = e.dataTransfer.getData('application/hub-media')
    if (mediaId) addToRundown(mediaId)
    else if (dragIdx !== null && dragIdx !== to) moveRundown(dragIdx, to)
    setDragIdx(null); setOverIdx(null)
  }

  return (
    <section className="panel flex min-h-0 flex-col p-3">
      <div className="mb-3 flex items-center justify-between px-1">
        <h2 className="font-semibold">Roteiro</h2>
        <span className="text-xs text-white/40">{cursor >= 0 ? cursor + 1 : '–'} de {rundown.length}</span>
      </div>

      <div className="-mr-1 min-h-0 flex-1 space-y-1.5 overflow-auto pr-1"
        onDragOver={(e) => e.preventDefault()} onDrop={(e) => onDrop(rundown.length, e)}>
        {rundown.map((r, i) => {
          const m = library.find((x) => x.id === r.mediaId)
          return (
            <div key={r.id} draggable
              onDragStart={() => setDragIdx(i)}
              onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setOverIdx(i) }}
              onDrop={(e) => { e.stopPropagation(); onDrop(i, e) }}
              onDoubleClick={() => goRundown(i)}
              className={`group rounded-xl border p-2.5 ${i === cursor ? 'border-accent bg-accent/15' : 'border-transparent bg-panel2 hover:border-line'} ${overIdx === i && dragIdx !== null ? 'border-t-accent' : ''}`}>
              <div className="flex items-center gap-2.5">
                <button onClick={() => goRundown(i)} title="Ir ao ar"
                  className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg text-xs font-bold ${i === cursor ? 'bg-accent text-white' : 'bg-bg text-white/60 hover:bg-accent/40'}`}>{i + 1}</button>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-semibold">{r.label}</div>
                  <div className="truncate text-xs text-white/40">{m ? m.title : 'mídia removida'} · {r.subtitle}</div>
                </div>
                <button className="opacity-0 group-hover:opacity-100" title="Remover" onClick={() => removeFromRundown(r.id)}><Trash2 size={14} className="text-white/40 hover:text-danger" /></button>
              </div>
              <div className="mt-2 flex items-center gap-2 pl-9">
                <span className="text-[11px] text-white/35">Destino</span>
                <TargetSelect value={r.target} onChange={(t) => setRundownTarget(r.id, t)} />
              </div>
            </div>
          )
        })}
        {rundown.length === 0 && <p className="py-10 text-center text-sm text-white/30">Arraste itens da biblioteca para montar o roteiro.</p>}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button className="btn !py-2.5" onClick={prevRundown}><SkipBack size={14} /> Anterior</button>
        <button className="btn btn-primary !py-2.5" onClick={nextRundown}>Próximo <SkipForward size={14} /></button>
      </div>
    </section>
  )
}
