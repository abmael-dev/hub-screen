import { useState } from 'react'
import { Layers, Monitor, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { BACKGROUND_PRESETS } from '@/shared/seed'
import { isElectron, useHub } from '@/store/hub'
import { Modal } from '@/components/ui'

export function Settings({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<'screens' | 'groups'>('screens')
  const screens = useHub((s) => s.screens)
  const groups = useHub((s) => s.groups)
  const displays = useHub((s) => s.displays)
  const { updateScreen, addScreen, removeScreen, setBackground, saveGroup, removeGroup, detectScreens } = useHub.getState()

  return (
    <Modal title="Configurações" onClose={onClose} wide>
      <div role="tablist" aria-label="Seções de configuração" className="mb-5 flex gap-2">
        <button role="tab" aria-selected={tab === 'screens'} className={`chip inline-flex items-center gap-1.5 ${tab === 'screens' ? 'on' : ''}`} onClick={() => setTab('screens')}>
          <Monitor size={13} strokeWidth={1.75} aria-hidden /> Telas ({screens.length})
        </button>
        <button role="tab" aria-selected={tab === 'groups'} className={`chip inline-flex items-center gap-1.5 ${tab === 'groups' ? 'on' : ''}`} onClick={() => setTab('groups')}>
          <Layers size={13} strokeWidth={1.75} aria-hidden /> Grupos de telas ({groups.length})
        </button>
      </div>

      {tab === 'screens' && (
        <div className="space-y-3">
          {screens.map((s) => (
            <div key={s.id} className="rounded-xl border border-line bg-panel2 p-4">
              <div className="grid grid-cols-[1fr_1.4fr_auto] gap-2">
                <input className="input" aria-label="Nome da tela" maxLength={60} value={s.name} onChange={(e) => updateScreen(s.id, { name: e.target.value })} />
                <input className="input" aria-label="Descrição da tela" maxLength={120} value={s.description} placeholder="Descrição (ex.: TV do palco)" onChange={(e) => updateScreen(s.id, { description: e.target.value })} />
                <button className="btn btn-danger btn-icon" title={`Remover ${s.name}`} aria-label={`Remover ${s.name}`} onClick={() => removeScreen(s.id)}><Trash2 size={14} /></button>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-muted">
                <label className="flex items-center gap-1.5">Resolução
                  <input className="input !w-20 tabular-nums" type="number" min={320} max={7680} aria-label="Largura em pixels" value={s.width} onChange={(e) => updateScreen(s.id, { width: Number(e.target.value) })} />×
                  <input className="input !w-20 tabular-nums" type="number" min={240} max={4320} aria-label="Altura em pixels" value={s.height} onChange={(e) => updateScreen(s.id, { height: Number(e.target.value) })} />
                </label>
                <label className="flex items-center gap-1.5">Papel
                  <select className="input !w-auto" value={s.role} onChange={(e) => updateScreen(s.id, { role: e.target.value as 'projection' | 'stage' })}>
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
                        updateScreen(s.id, {
                          displayId: val,
                          ...(d ? { width: d.width, height: d.height } : {})
                        })
                      }}
                    >
                      <option value="">Janela flutuante</option>
                      {displays.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.label} ({d.width}×{d.height}){d.primary ? ' · Principal' : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label className="flex cursor-pointer items-center gap-1.5"><input type="checkbox" checked={s.enabled} onChange={(e) => updateScreen(s.id, { enabled: e.target.checked })} /> Ativa</label>
              </div>
              <div className="mt-3.5">
                <div className="mb-1.5 text-xs text-muted">Fundo de espera</div>
                <div className="flex flex-wrap gap-2">
                  {BACKGROUND_PRESETS.map((p) => {
                    const active = s.background.type === p.bg.type && s.background.value === p.bg.value
                    return (
                      <button key={p.name} title={p.name} aria-label={p.name} aria-pressed={active} onClick={() => setBackground(s.id, p.bg)}
                        className={`h-9 w-16 cursor-pointer rounded-md border transition-colors ${active ? 'border-accent2 ring-1 ring-accent2' : 'border-line2 hover:border-accent2'}`}
                        style={p.bg.type === 'logo' ? { background: '#000 center / 55% no-repeat url(./logo.png)' } : { background: p.bg.value }} />
                    )
                  })}
                </div>
              </div>
            </div>
          ))}
          <div className="flex gap-2 pt-1">
            <button className="btn flex-1" onClick={addScreen}><Plus size={14} /> Adicionar tela</button>
            {isElectron && (
              <button className="btn btn-primary" onClick={() => void detectScreens()}>
                <RefreshCw size={14} /> Detectar monitores ({displays.length})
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
          {groups.map((g) => (
            <div key={g.id} className="rounded-xl border border-line bg-panel2 p-4">
              <div className="flex gap-2">
                <input className="input" aria-label="Nome do grupo" maxLength={60} value={g.name} onChange={(e) => saveGroup({ ...g, name: e.target.value })} />
                <button className="btn btn-danger btn-icon" title={`Remover grupo ${g.name}`} aria-label={`Remover grupo ${g.name}`} onClick={() => removeGroup(g.id)}><Trash2 size={14} /></button>
              </div>
              <div className="mt-3 flex flex-wrap gap-4 text-sm text-fg">
                {screens.filter((s) => s.role === 'projection').map((s) => (
                  <label key={s.id} className="flex cursor-pointer items-center gap-1.5">
                    <input type="checkbox" checked={g.screenIds.includes(s.id)}
                      onChange={(e) => saveGroup({ ...g, screenIds: e.target.checked ? [...g.screenIds, s.id] : g.screenIds.filter((x) => x !== s.id) })} />
                    {s.name}
                  </label>
                ))}
              </div>
            </div>
          ))}
          {groups.length === 0 && (
            <p className="py-6 text-center text-sm text-muted">Nenhum grupo criado ainda. Agrupe telas para enviar conteúdo para várias de uma vez.</p>
          )}
          <button className="btn w-full" onClick={() => saveGroup({ id: `g-${Math.random().toString(36).slice(2, 7)}`, name: 'Novo grupo', screenIds: [] })}><Plus size={14} /> Novo grupo</button>
        </div>
      )}
    </Modal>
  )
}
