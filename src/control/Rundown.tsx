import { useState } from 'react'
import { GripVertical, Repeat, SkipBack, SkipForward, Trash2 } from 'lucide-react'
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
    <section className="panel flex min-h-0 flex-col p-3" aria-label="Roteiro">
      <div className="mb-3 flex items-center justify-between px-1">
        <h2 className="font-semibold">Roteiro</h2>
        <span className="text-xs tabular-nums text-muted">{cursor >= 0 ? cursor + 1 : '–'} de {rundown.length}</span>
      </div>

      <div className="-mr-1 min-h-0 flex-1 space-y-1.5 overflow-auto pr-1"
        onDragOver={(e) => e.preventDefault()} onDrop={(e) => onDrop(rundown.length, e)}>
        {rundown.map((r, i) => {
          const m = library.find((x) => x.id === r.mediaId)
          const active = i === cursor
          return (
            <div key={r.id} draggable
              onDragStart={() => setDragIdx(i)}
              onDragEnd={() => { setDragIdx(null); setOverIdx(null) }}
              onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setOverIdx(i) }}
              onDrop={(e) => { e.stopPropagation(); onDrop(i, e) }}
              onDoubleClick={() => goRundown(i)}
              aria-current={active ? 'step' : undefined}
              className={`group rounded-xl border p-2.5 transition-colors ${active ? 'border-accent bg-accent/15' : 'border-transparent bg-panel2 hover:border-line2'} ${overIdx === i && dragIdx !== null ? 'border-t-accent2' : ''}`}>
              <div className="flex items-center gap-2">
                <GripVertical size={13} strokeWidth={1.75} className="shrink-0 text-white/20 transition-colors group-hover:text-subtle" aria-hidden />
                <button onClick={() => goRundown(i)} title="Ir ao ar" aria-label={`Enviar item ${i + 1}: ${r.label}`}
                  className={`grid h-7 w-7 shrink-0 cursor-pointer place-items-center rounded-lg text-xs font-bold tabular-nums transition-colors ${active ? 'bg-accent text-white' : 'bg-bg text-muted hover:bg-accent/40 hover:text-white'}`}>{i + 1}</button>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-semibold">{r.label}</span>
                    {m?.loop && <Repeat size={11} strokeWidth={2} className="shrink-0 text-accent2" aria-label="Repetição ativa" />}
                  </div>
                  <div className="truncate text-xs text-muted">{m ? m.title : 'mídia removida'} · {r.subtitle}</div>
                </div>
                <button className="btn btn-ghost btn-icon reveal hover:!text-danger" title="Remover do roteiro" aria-label={`Remover ${r.label} do roteiro`} onClick={() => removeFromRundown(r.id)}>
                  <Trash2 size={14} strokeWidth={1.75} />
                </button>
              </div>
              <div className="mt-2 flex items-center gap-2 pl-[3.25rem]">
                <span className="text-[11px] text-subtle">Destino</span>
                <TargetSelect value={r.target} onChange={(t) => setRundownTarget(r.id, t)} />
              </div>
            </div>
          )
        })}
        {rundown.length === 0 && (
          <div className="px-4 py-12 text-center">
            <p className="text-sm text-muted">Seu roteiro está vazio.</p>
            <p className="mt-1 text-xs text-subtle">Arraste itens da biblioteca ou clique em + para montar a sequência do evento.</p>
          </div>
        )}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button className="btn !py-2.5" disabled={rundown.length === 0} title="Item anterior (↑)" onClick={prevRundown}><SkipBack size={14} strokeWidth={1.75} /> Anterior</button>
        <button className="btn btn-primary !py-2.5" disabled={rundown.length === 0} title="Próximo item (↓)" onClick={nextRundown}>Próximo <SkipForward size={14} strokeWidth={1.75} /></button>
      </div>
    </section>
  )
}
