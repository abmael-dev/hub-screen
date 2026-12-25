import { useRef, useState } from 'react'
import { ArrowDown, ArrowUp, ChevronDown, Copy, ListOrdered, Plus, Trash2 } from 'lucide-react'
import type { MediaItem, RundownItem, ScreenConfig } from '@/shared/types'
import { isElectron, resolveTarget, useHub } from '@/store/hub'
import { MediaPicker } from '@/components/MediaPicker'
import { Modal } from '@/components/ui'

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

export function RundownEditor({ onClose }: { onClose: () => void }) {
  const rundown = useHub((s) => s.rundown)
  const library = useHub((s) => s.library)
  const screens = useHub((s) => s.screens)
  const groups = useHub((s) => s.groups)
  const defaultTarget = useHub((s) => s.defaultTarget)
  const {
    addToRundown,
    updateRundownItem,
    setRundownScreen,
    duplicateRundownItem,
    removeFromRundown,
    clearRundown,
    moveRundown,
    importDialog,
    importFiles
  } = useHub.getState()

  const projectionScreens = screens.filter((s) => s.role === 'projection')

  const [newLabel, setNewLabel] = useState('')
  const [newMediaId, setNewMediaId] = useState<string>(library[0]?.id ?? '')
  const [expandedId, setExpandedId] = useState<string | null>(rundown[0]?.id ?? null)
  const [confirmClear, setConfirmClear] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const pendingImportCb = useRef<((first: MediaItem) => void) | null>(null)

  const triggerImport = async (onImported: (first: MediaItem) => void) => {
    if (isElectron) {
      const items = await importDialog()
      if (items[0]) onImported(items[0])
      return
    }
    pendingImportCb.current = onImported
    fileRef.current?.click()
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files?.length) {
      const items = await importFiles(files)
      if (items[0]) pendingImportCb.current?.(items[0])
    }
    pendingImportCb.current = null
    e.target.value = ''
  }

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newMediaId) return
    addToRundown(newMediaId, defaultTarget, newLabel)
    setNewLabel('')
  }

  return (
    <Modal title="Configurar roteiro" onClose={onClose} wide>
      <input ref={fileRef} type="file" multiple accept="video/*,image/*,.pdf,application/pdf" hidden onChange={(e) => void handleFileChange(e)} />
      <div className="space-y-4">
        {/* Barra slim para adicionar passo */}
        <form onSubmit={handleAdd} className="grid items-stretch gap-2 sm:grid-cols-[1fr_1.1fr_auto]">
          <input
            className="input h-9 !py-1.5 text-xs"
            maxLength={80}
            aria-label="Nome do novo passo"
            placeholder="Nome do passo (ex.: Abertura)"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
          />
          <MediaPicker
            ariaLabel="Mídia inicial do passo"
            value={newMediaId}
            library={library}
            allowScreenActions={false}
            align="left"
            triggerClassName="h-9 !py-1.5"
            onChange={setNewMediaId}
            onImport={() => void triggerImport((first) => {
              setNewMediaId(first.id)
              if (!newLabel.trim()) setNewLabel(first.title.replace(/\.\w+$/, ''))
            })}
          />
          <button type="submit" className="btn btn-primary h-9 !py-1.5" disabled={!newMediaId}>
            <Plus size={14} strokeWidth={2} /> Adicionar passo
          </button>
        </form>

        {/* Lista slim de passos com configuração por tela sob demanda */}
        <div className="max-h-[48vh] space-y-2 overflow-auto pr-1">
          {rundown.map((item, i) => {
            const expanded = expandedId === item.id
            const configuredCount = projectionScreens.filter((sc) => mediaForScreen(item, sc.id, screens, groups)).length
            return (
              <div key={item.id} className="rounded-xl border border-line bg-panel2">
                <div className="flex items-center gap-2 p-2.5">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-bg text-xs font-semibold tabular-nums text-muted">
                    {i + 1}
                  </span>
                  <input
                    className="input !py-1 text-xs font-medium"
                    aria-label={`Nome do passo ${i + 1}`}
                    maxLength={80}
                    value={item.label}
                    onChange={(e) => updateRundownItem(item.id, { label: e.target.value })}
                  />
                  <button
                    type="button"
                    className={`btn !px-2.5 !py-1 text-xs ${expanded ? '!border-line2 !bg-panel3 !text-white' : ''}`}
                    aria-expanded={expanded}
                    onClick={() => setExpandedId(expanded ? null : item.id)}
                  >
                    Telas ({configuredCount}/{projectionScreens.length})
                    <ChevronDown size={13} strokeWidth={1.75} className={`transition-transform ${expanded ? 'rotate-180' : ''}`} />
                  </button>
                  <div className="flex items-center gap-0.5">
                    <button type="button" className="btn btn-ghost btn-icon" disabled={i === 0} title="Subir" aria-label={`Subir ${item.label}`} onClick={() => moveRundown(i, i - 1)}>
                      <ArrowUp size={13} strokeWidth={1.75} />
                    </button>
                    <button type="button" className="btn btn-ghost btn-icon" disabled={i === rundown.length - 1} title="Descer" aria-label={`Descer ${item.label}`} onClick={() => moveRundown(i, i + 1)}>
                      <ArrowDown size={13} strokeWidth={1.75} />
                    </button>
                    <button type="button" className="btn btn-ghost btn-icon" title="Duplicar" aria-label={`Duplicar ${item.label}`} onClick={() => duplicateRundownItem(item.id)}>
                      <Copy size={13} strokeWidth={1.75} />
                    </button>
                    <button type="button" className="btn btn-ghost btn-icon hover:!text-danger" title="Remover" aria-label={`Remover ${item.label}`} onClick={() => removeFromRundown(item.id)}>
                      <Trash2 size={13} strokeWidth={1.75} />
                    </button>
                  </div>
                </div>

                {expanded && (
                  <div className="space-y-1.5 border-t border-line/70 px-3 py-2.5">
                    {projectionScreens.map((sc) => (
                      <div key={sc.id} className="grid grid-cols-[120px_1fr] items-center gap-2">
                        <span className="truncate text-xs text-muted" title={`${sc.name} · ${sc.description}`}>
                          {sc.name}
                        </span>
                        <MediaPicker
                          ariaLabel={`${sc.name} no passo ${item.label}`}
                          value={mediaForScreen(item, sc.id, screens, groups)}
                          library={library}
                          align="left"
                          onChange={(val) => setRundownScreen(item.id, sc.id, val)}
                          onImport={() => void triggerImport((first) => setRundownScreen(item.id, sc.id, first.id))}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}

          {rundown.length === 0 && (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line2 py-10 text-center">
              <ListOrdered size={22} strokeWidth={1.5} className="mb-2 text-subtle" aria-hidden />
              <p className="text-sm font-medium text-muted">Nenhum passo no roteiro</p>
              <p className="mt-1 text-xs text-subtle">Adicione um passo acima para montar a sequência.</p>
            </div>
          )}
        </div>

        {/* Rodapé */}
        <div className="flex items-center justify-between border-t border-line pt-4">
          {rundown.length > 0 ? (
            confirmClear ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted">Remover todos os passos?</span>
                <button type="button" className="btn btn-danger on" onClick={() => { clearRundown(); setConfirmClear(false) }}>Confirmar</button>
                <button type="button" className="btn btn-ghost" onClick={() => setConfirmClear(false)}>Cancelar</button>
              </div>
            ) : (
              <button type="button" className="btn btn-ghost hover:!text-danger" onClick={() => setConfirmClear(true)}>
                <Trash2 size={14} strokeWidth={1.75} /> Limpar roteiro
              </button>
            )
          ) : <span />}

          <button type="button" className="btn btn-primary" onClick={onClose}>Concluir</button>
        </div>
      </div>
    </Modal>
  )
}
