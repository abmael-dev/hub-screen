import { useState } from 'react'
import { Check, Layers, Monitor, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { LIMITS, uid } from '@/shared/engine'
import { BACKGROUND_PRESETS, SEED_SCREENS } from '@/shared/seed'
import type { IdleBackground, ScreenConfig, ScreenGroup } from '@/shared/types'
import { isElectron, useHub } from '@/store/hub'
import { Modal } from '@/components/ui'

function CharCount({ len, max }: { len: number; max: number }) {
  const near = len >= max - 4
  return (
    <span className={`pointer-events-none select-none text-[11px] tabular-nums ${near ? 'text-accent2' : 'text-subtle'}`}>
      {len}/{max}
    </span>
  )
}

export function Settings({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<'screens' | 'groups'>('screens')
  const savedScreens = useHub((s) => s.screens)
  const savedGroups = useHub((s) => s.groups)
  const displays = useHub((s) => s.displays)
  const { applySettings, detectScreens } = useHub.getState()

  // Rascunho local: só persiste ao clicar em "Salvar e voltar"
  const [draftScreens, setDraftScreens] = useState<ScreenConfig[]>(() => savedScreens.map((s) => ({ ...s, background: { ...s.background } })))
  const [draftGroups, setDraftGroups] = useState<ScreenGroup[]>(() => savedGroups.map((g) => ({ ...g, screenIds: [...g.screenIds] })))

  const dirty =
    JSON.stringify(draftScreens) !== JSON.stringify(savedScreens) ||
    JSON.stringify(draftGroups) !== JSON.stringify(savedGroups)

  const patchScreen = (id: string, patch: Partial<ScreenConfig>) => {
    setDraftScreens((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch, id: s.id } : s)))
  }

  const atMaxScreens = draftScreens.length >= LIMITS.maxScreens

  const addDraftScreen = () => {
    if (draftScreens.length >= LIMITS.maxScreens) return
    const sc: ScreenConfig = {
      id: `tela-${uid()}`,
      name: `Tela ${draftScreens.length + 1}`,
      description: 'Nova saída',
      width: 1920,
      height: 1080,
      role: 'projection',
      enabled: true,
      background: SEED_SCREENS[0].background
    }
    setDraftScreens((prev) => [...prev, sc])
  }

  const removeDraftScreen = (id: string) => {
    setDraftScreens((prev) => prev.filter((s) => s.id !== id))
    setDraftGroups((prev) => prev.map((g) => ({ ...g, screenIds: g.screenIds.filter((x) => x !== id) })))
  }

  const setDraftBackground = (id: string, bg: IdleBackground) => patchScreen(id, { background: bg })

  const updateDraftGroup = (group: ScreenGroup) => {
    setDraftGroups((prev) => prev.map((g) => (g.id === group.id ? group : g)))
  }

  const addDraftGroup = () => {
    setDraftGroups((prev) => [...prev, { id: `g-${uid()}`, name: 'Novo grupo', screenIds: [] }])
  }

  const removeDraftGroup = (id: string) => {
    setDraftGroups((prev) => prev.filter((g) => g.id !== id))
  }

  const handleSave = () => {
    applySettings(draftScreens, draftGroups)
    onClose()
  }

  return (
    <Modal title="Configurações" onClose={onClose} wide>
      <div role="tablist" aria-label="Seções de configuração" className="mb-5 flex gap-2">
        <button role="tab" aria-selected={tab === 'screens'} className={`chip inline-flex items-center gap-1.5 ${tab === 'screens' ? 'on' : ''}`} onClick={() => setTab('screens')}>
          <Monitor size={13} strokeWidth={1.75} aria-hidden /> Telas ({draftScreens.length}/{LIMITS.maxScreens})
        </button>
        <button role="tab" aria-selected={tab === 'groups'} className={`chip inline-flex items-center gap-1.5 ${tab === 'groups' ? 'on' : ''}`} onClick={() => setTab('groups')}>
          <Layers size={13} strokeWidth={1.75} aria-hidden /> Grupos de telas ({draftGroups.length})
        </button>
      </div>

      {tab === 'screens' && (
        <div className="space-y-3">
          {draftScreens.map((s) => (
            <div key={s.id} className="rounded-xl border border-line bg-panel2 p-4">
              <div className="grid grid-cols-[1fr_1.4fr_auto] items-start gap-2">
                <div>
                  <div className="mb-1 flex items-center justify-between px-0.5">
                    <span className="text-[11px] text-muted">Nome da tela</span>
                    <CharCount len={s.name.length} max={LIMITS.screenName} />
                  </div>
                  <input
                    className="input"
                    aria-label="Nome da tela"
                    maxLength={LIMITS.screenName}
                    value={s.name}
                    onChange={(e) => patchScreen(s.id, { name: e.target.value })}
                  />
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between px-0.5">
                    <span className="text-[11px] text-muted">Descrição</span>
                    <CharCount len={s.description.length} max={LIMITS.screenDesc} />
                  </div>
                  <input
                    className="input"
                    aria-label="Descrição da tela"
                    maxLength={LIMITS.screenDesc}
                    value={s.description}
                    placeholder="Ex.: TV do palco"
                    onChange={(e) => patchScreen(s.id, { description: e.target.value })}
                  />
                </div>
                <button
                  className="btn btn-danger btn-icon mt-5"
                  title={`Remover ${s.name}`}
                  aria-label={`Remover ${s.name}`}
                  onClick={() => removeDraftScreen(s.id)}
                >
                  <Trash2 size={14} strokeWidth={1.75} />
                </button>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted">
                <label className="flex items-center gap-1.5">Resolução
                  <input className="input !w-20 tabular-nums" type="number" min={320} max={7680} aria-label="Largura em pixels" value={s.width} onChange={(e) => patchScreen(s.id, { width: Number(e.target.value) })} />×
                  <input className="input !w-20 tabular-nums" type="number" min={240} max={4320} aria-label="Altura em pixels" value={s.height} onChange={(e) => patchScreen(s.id, { height: Number(e.target.value) })} />
                </label>
                <label className="flex items-center gap-1.5">Papel
                  <select className="input !w-auto" value={s.role} onChange={(e) => patchScreen(s.id, { role: e.target.value as 'projection' | 'stage' })}>
                    <option value="projection">Projeção</option>
                    <option value="stage">Retorno (palco)</option>
                  </select>
                </label>
                {isElectron && (
                  <label className="flex items-center gap-1.5">Monitor
                    <select
                      className="input !w-auto"
                      value={s.displayId ?? ''}
                      onChange={(e) => {
                        const val = e.target.value ? Number(e.target.value) : undefined
                        const d = displays.find((x) => x.id === val)
                        patchScreen(s.id, {
                          displayId: val,
                          ...(d ? { width: d.width, height: d.height } : {})
                        })
                      }}
                    >
                      {s.displayId != null && !displays.some((d) => d.id === s.displayId) && (
                        <option value={s.displayId}>Monitor desconectado</option>
                      )}
                      <option value="">Janela flutuante</option>
                      {displays.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.label} ({d.width}×{d.height}){d.primary ? ' · Principal (Monitor 1)' : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label className="flex cursor-pointer items-center gap-1.5">
                  <input type="checkbox" checked={s.enabled} onChange={(e) => patchScreen(s.id, { enabled: e.target.checked })} /> Ativa
                </label>
              </div>
              <div className="mt-3.5">
                <div className="mb-1.5 text-xs text-muted">Fundo de espera</div>
                <div className="flex flex-wrap gap-2">
                  {BACKGROUND_PRESETS.map((p) => {
                    const active = s.background.type === p.bg.type && s.background.value === p.bg.value
                    return (
                      <button
                        key={p.name}
                        title={p.name}
                        aria-label={p.name}
                        aria-pressed={active}
                        onClick={() => setDraftBackground(s.id, p.bg)}
                        className={`h-9 w-16 cursor-pointer rounded-md border transition-colors ${active ? 'border-accent2 ring-1 ring-accent2' : 'border-line2 hover:border-accent2'}`}
                        style={p.bg.type === 'logo' ? { background: '#000 center / 55% no-repeat url(./logo.png)' } : { background: p.bg.value }}
                      />
                    )
                  })}
                </div>
              </div>
            </div>
          ))}
          <div className="flex gap-2 pt-1">
            <button className="btn flex-1" disabled={atMaxScreens} title={atMaxScreens ? `Limite máximo de ${LIMITS.maxScreens} telas atingido` : 'Adicionar nova tela'} onClick={addDraftScreen}>
              <Plus size={14} strokeWidth={1.75} /> {atMaxScreens ? `Limite de ${LIMITS.maxScreens} telas` : 'Adicionar tela'}
            </button>
            {isElectron && (
              <button className="btn" onClick={() => void detectScreens()}>
                <RefreshCw size={14} strokeWidth={1.75} /> Detectar monitores ({displays.length})
              </button>
            )}
          </div>
          {!isElectron && (
            <p className="text-xs text-subtle">No app desktop (Electron), as telas são detectadas automaticamente a partir dos monitores/projetores conectados.</p>
          )}
        </div>
      )}

      {tab === 'groups' && (
        <div className="space-y-3">
          {draftGroups.map((g) => (
            <div key={g.id} className="rounded-xl border border-line bg-panel2 p-4">
              <div className="mb-1 flex items-center justify-between px-0.5">
                <span className="text-[11px] text-muted">Nome do grupo</span>
                <CharCount len={g.name.length} max={LIMITS.groupName} />
              </div>
              <div className="flex gap-2">
                <input
                  className="input"
                  aria-label="Nome do grupo"
                  maxLength={LIMITS.groupName}
                  value={g.name}
                  onChange={(e) => updateDraftGroup({ ...g, name: e.target.value })}
                />
                <button className="btn btn-danger btn-icon" title={`Remover grupo ${g.name}`} aria-label={`Remover grupo ${g.name}`} onClick={() => removeDraftGroup(g.id)}>
                  <Trash2 size={14} strokeWidth={1.75} />
                </button>
              </div>
              <div className="mt-3 flex flex-wrap gap-4 text-sm text-fg">
                {draftScreens.filter((s) => s.role === 'projection').map((s) => (
                  <label key={s.id} className="flex cursor-pointer items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={g.screenIds.includes(s.id)}
                      onChange={(e) => updateDraftGroup({ ...g, screenIds: e.target.checked ? [...g.screenIds, s.id] : g.screenIds.filter((x) => x !== s.id) })}
                    />
                    {s.name}
                  </label>
                ))}
              </div>
            </div>
          ))}
          {draftGroups.length === 0 && (
            <p className="py-6 text-center text-sm text-muted">Nenhum grupo criado ainda. Agrupe telas para enviar conteúdo para várias de uma vez.</p>
          )}
          <button className="btn w-full" onClick={addDraftGroup}><Plus size={14} strokeWidth={1.75} /> Novo grupo</button>
        </div>
      )}

      {/* Rodapé padrão: Cancelar + Salvar e voltar */}
      <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
        <span className="text-xs text-muted">
          {dirty ? 'Há alterações não salvas' : 'Nenhuma alteração pendente'}
        </span>
        <div className="flex items-center gap-2">
          <button type="button" className="btn" onClick={onClose}>Cancelar</button>
          <button type="button" className="btn btn-primary" onClick={handleSave}>
            <Check size={14} strokeWidth={2} /> Salvar e voltar
          </button>
        </div>
      </div>
    </Modal>
  )
}
