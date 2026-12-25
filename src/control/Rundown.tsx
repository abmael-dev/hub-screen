import { useRef, useState } from 'react'
import { ChevronDown, GripVertical, ListPlus, PanelRightClose, Play, Plus, Repeat, RotateCcw, SkipBack, SkipForward, SlidersHorizontal, Trash2 } from 'lucide-react'
import type { MediaItem, RundownItem, ScreenConfig } from '@/shared/types'
import { isElectron, resolveTarget, targetLabel, useHub } from '@/store/hub'
import { CLEAR_VALUE, MediaPicker } from '@/components/MediaPicker'
import { RundownEditor } from './RundownEditor'

/** Retorna qual mídia está definida para uma tela específica naquele passo. */
function mediaForScreen(
  item: RundownItem,
  screenId: string,
  allScreens: ScreenConfig[],
  groups: { id: string; name: string; screenIds: string[] }[]
): string {
  if (item.screens) return item.screens[screenId] ?? ''
  const targets = resolveTarget({ screens: allScreens, groups }, item.target)
  return targets.includes(screenId) ? item.mediaId : ''
}

/** Resumo curto (slim) de quais telas este passo altera. */
function stepSummary(
  item: RundownItem,
  screens: ScreenConfig[],
  groups: { id: string; name: string; screenIds: string[] }[],
  library: MediaItem[]
): string {
  if (!item.screens) {
    const m = library.find((x) => x.id === item.mediaId)
    return `${targetLabel({ screens, groups }, item.target)} · ${m ? m.title.replace(/\.\w+$/, '') : 'mídia removida'}`
  }
  const active = screens.filter((s) => s.role === 'projection' && item.screens?.[s.id])
  if (active.length === 0) return 'Nenhuma tela configurada'
  if (active.length === screens.filter((s) => s.role === 'projection').length) {
    const vals = new Set(active.map((s) => item.screens![s.id]))
    if (vals.size === 1) {
      const only = [...vals][0]
      if (only === CLEAR_VALUE) return 'Todas · Limpar'
      const m = library.find((x) => x.id === only)
      return `Todas · ${m ? m.title.replace(/\.\w+$/, '') : 'mídia'}`
    }
  }
  return active.map((s) => s.name).join(' · ')
}

export function Rundown({ onCollapse }: { onCollapse?: () => void }) {
  const rundown = useHub((s) => s.rundown)
  const cursor = useHub((s) => s.cursor)
  const library = useHub((s) => s.library)
  const screens = useHub((s) => s.screens)
  const groups = useHub((s) => s.groups)
  const {
    goRundown,
    nextRundown,
    prevRundown,
    setRundownScreen,
    removeFromRundown,
    moveRundown,
    addToRundown,
    importDialog,
    importFiles
  } = useHub.getState()

  const [dragIdx, setDragIdx] = useState<number | null>(null)
  const [overIdx, setOverIdx] = useState<number | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [editorOpen, setEditorOpen] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const pendingImport = useRef<{ itemId: string; screenId: string } | null>(null)

  const projectionScreens = screens.filter((s) => s.role === 'projection')

  const onDrop = (to: number, e: React.DragEvent) => {
    e.preventDefault()
    const mediaId = e.dataTransfer.getData('application/hub-media')
    if (mediaId) addToRundown(mediaId)
    else if (dragIdx !== null && dragIdx !== to) moveRundown(dragIdx, to)
    setDragIdx(null); setOverIdx(null)
  }

  const triggerImportFor = async (itemId: string, screenId: string) => {
    if (isElectron) {
      const items = await importDialog()
      if (items[0]) setRundownScreen(itemId, screenId, items[0].id)
      return
    }
    pendingImport.current = { itemId, screenId }
    fileRef.current?.click()
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    const ctx = pendingImport.current
    if (files?.length && ctx) {
      const items = await importFiles(files)
      if (items[0]) setRundownScreen(ctx.itemId, ctx.screenId, items[0].id)
    }
    pendingImport.current = null
    e.target.value = ''
  }

  const started = cursor >= 0
  const atEnd = started && cursor >= rundown.length - 1

  return (
    <section className="panel flex min-h-0 flex-col p-3" aria-label="Roteiro">
      <input ref={fileRef} type="file" multiple accept="video/*,image/*,.pdf,application/pdf" hidden onChange={(e) => void handleFileChange(e)} />

      <div className="mb-3 flex items-center justify-between gap-2 px-1">
        <div className="flex min-w-0 items-center gap-2">
          <h2 className="truncate font-semibold">Roteiro</h2>
          <span className="shrink-0 text-xs tabular-nums text-muted">{started ? cursor + 1 : '–'} de {rundown.length}</span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button className="btn btn-ghost !px-2 !py-1 text-xs" onClick={() => setEditorOpen(true)} title="Gerenciar etapas do roteiro">
            <SlidersHorizontal size={13} strokeWidth={1.75} /> Configurar
          </button>
          {onCollapse && (
            <button
              type="button"
              className="btn btn-icon btn-ghost shrink-0"
              title="Recolher roteiro"
              aria-label="Recolher roteiro"
              onClick={onCollapse}
            >
              <PanelRightClose size={15} strokeWidth={1.75} />
            </button>
          )}
        </div>
      </div>

      <div
        className="-mr-1 min-h-0 flex-1 space-y-1.5 overflow-auto pr-1"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => onDrop(rundown.length, e)}
      >
        {rundown.map((r, i) => {
          const active = i === cursor
          const expanded = expandedId === r.id
          const m = library.find((x) => x.id === r.mediaId)
          return (
            <div
              key={r.id}
              draggable={!expanded}
              onDragStart={() => setDragIdx(i)}
              onDragEnd={() => { setDragIdx(null); setOverIdx(null) }}
              onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setOverIdx(i) }}
              onDrop={(e) => { e.stopPropagation(); onDrop(i, e) }}
              onDoubleClick={() => goRundown(i)}
              aria-current={active ? 'step' : undefined}
              className={`group rounded-xl border transition-colors ${
                active ? 'border-accent/70 bg-accent/12' : 'border-transparent bg-panel2 hover:border-line2'
              } ${overIdx === i && dragIdx !== null ? 'border-t-accent2' : ''}`}
            >
              {/* Linha principal slim */}
              <div className="flex items-center gap-2 p-2">
                <GripVertical size={13} strokeWidth={1.75} className="shrink-0 text-white/20 transition-colors group-hover:text-subtle" aria-hidden />
                <button
                  onClick={() => goRundown(i)}
                  title="Ir ao ar agora"
                  aria-label={`Executar passo ${i + 1}: ${r.label}`}
                  className={`grid h-6 w-6 shrink-0 cursor-pointer place-items-center rounded-md text-xs font-semibold tabular-nums transition-colors ${
                    active ? 'bg-accent text-white' : 'bg-bg text-muted hover:bg-panel3 hover:text-white'
                  }`}
                >
                  {i + 1}
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-medium">{r.label}</span>
                    {!r.screens && m?.loop && <Repeat size={11} strokeWidth={2} className="shrink-0 text-accent2" aria-label="Repetição ativa" />}
                  </div>
                  <div className="truncate text-[11px] text-muted">{stepSummary(r, screens, groups, library)}</div>
                </div>
                <div className="flex shrink-0 items-center gap-0.5">
                  <button
                    className={`btn btn-ghost btn-icon ${expanded ? '!bg-panel3 !text-white' : ''}`}
                    aria-expanded={expanded}
                    title="Configurar telas deste passo"
                    aria-label={`Configurar telas do passo ${r.label}`}
                    onClick={() => setExpandedId(expanded ? null : r.id)}
                  >
                    <ChevronDown size={14} strokeWidth={1.75} className={`transition-transform ${expanded ? 'rotate-180' : ''}`} />
                  </button>
                  <button
                    className="btn btn-ghost btn-icon reveal hover:!text-danger"
                    title="Remover passo"
                    aria-label={`Remover ${r.label}`}
                    onClick={() => removeFromRundown(r.id)}
                  >
                    <Trash2 size={13} strokeWidth={1.75} />
                  </button>
                </div>
              </div>

              {/* Configuração slim por tela (abre só quando expandido) */}
              {expanded && (
                <div className="space-y-1.5 border-t border-line/70 px-2.5 py-2">
                  {projectionScreens.map((sc) => (
                    <div key={sc.id} className="grid grid-cols-[64px_1fr] items-center gap-2">
                      <span className="truncate text-[11px] font-medium text-muted" title={sc.name}>
                        {sc.name}
                      </span>
                      <MediaPicker
                        ariaLabel={`${sc.name} no passo ${r.label}`}
                        value={mediaForScreen(r, sc.id, screens, groups)}
                        library={library}
                        onChange={(val) => setRundownScreen(r.id, sc.id, val)}
                        onImport={() => void triggerImportFor(r.id, sc.id)}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}

        {rundown.length === 0 && (
          <div className="flex h-full min-h-[260px] flex-col items-center justify-center rounded-xl border border-dashed border-line2/80 bg-bg/40 px-6 py-10 text-center">
            <div className="mb-3 grid h-11 w-11 place-items-center rounded-xl bg-accent/15 text-accent2 ring-1 ring-accent/25">
              <ListPlus size={20} strokeWidth={1.75} aria-hidden />
            </div>
            <h3 className="text-sm font-semibold text-fg">Crie um novo roteiro</h3>
            <p className="mt-1.5 max-w-[230px] text-xs leading-relaxed text-muted">
              Organize a sequência da sua apresentação adicionando etapas ou arrastando mídias da biblioteca.
            </p>
            <button
              type="button"
              className="btn btn-primary mt-4"
              onClick={() => setEditorOpen(true)}
            >
              <Plus size={14} strokeWidth={2} /> Criar roteiro
            </button>
          </div>
        )}
      </div>

      {/* Ação principal: Iniciar roteiro -> depois Anterior / Próximo */}
      <div className="mt-3">
        {!started ? (
          <button
            className="btn btn-primary w-full !py-2.5 text-sm"
            disabled={rundown.length === 0}
            onClick={() => goRundown(0)}
          >
            <Play size={15} strokeWidth={2} /> Iniciar roteiro
          </button>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <button
              className="btn !py-2.5"
              disabled={cursor <= 0}
              title="Passo anterior (↑)"
              onClick={prevRundown}
            >
              <SkipBack size={14} strokeWidth={1.75} /> Anterior
            </button>
            {atEnd ? (
              <button
                className="btn btn-primary !py-2.5"
                title="Voltar ao primeiro passo"
                onClick={() => goRundown(0)}
              >
                <RotateCcw size={14} strokeWidth={1.75} /> Recomeçar
              </button>
            ) : (
              <button
                className="btn btn-primary !py-2.5"
                title="Próximo passo (↓)"
                onClick={nextRundown}
              >
                Próximo <SkipForward size={14} strokeWidth={1.75} />
              </button>
            )}
          </div>
        )}
      </div>

      {editorOpen && <RundownEditor onClose={() => setEditorOpen(false)} />}
    </section>
  )
}
