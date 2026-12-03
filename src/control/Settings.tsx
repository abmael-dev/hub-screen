import { useState } from 'react'
import { Plus, RefreshCw, Trash2 } from 'lucide-react'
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
      <div className="mb-4 flex gap-2">
        <button className={`chip ${tab === 'screens' ? 'on' : ''}`} onClick={() => setTab('screens')}>Telas</button>
        <button className={`chip ${tab === 'groups' ? 'on' : ''}`} onClick={() => setTab('groups')}>Grupos de telas</button>
      </div>

      {tab === 'screens' && (
        <div className="space-y-3">
          {screens.map((s) => (
            <div key={s.id} className="rounded-xl border border-line bg-panel2 p-3">
              <div className="grid grid-cols-[1fr_1.4fr_auto] gap-2">
                <input className="input" value={s.name} onChange={(e) => updateScreen(s.id, { name: e.target.value })} />
                <input className="input" value={s.description} placeholder="Descrição (ex.: TV do palco)" onChange={(e) => updateScreen(s.id, { description: e.target.value })} />
                <button className="btn btn-danger" onClick={() => removeScreen(s.id)}><Trash2 size={14} /></button>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-white/60">
                <label className="flex items-center gap-1">Resolução
                  <input className="input !w-20" type="number" value={s.width} onChange={(e) => updateScreen(s.id, { width: Number(e.target.value) })} />x
                  <input className="input !w-20" type="number" value={s.height} onChange={(e) => updateScreen(s.id, { height: Number(e.target.value) })} />
                </label>
                <label className="flex items-center gap-1">Papel
                  <select className="input !w-auto" value={s.role} onChange={(e) => updateScreen(s.id, { role: e.target.value as 'projection' | 'stage' })}>
                    <option value="projection">Projeção</option>
                    <option value="stage">Retorno (palco)</option>
                  </select>
                </label>
                {isElectron && (
                  <label className="flex items-center gap-1">Monitor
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
                          {d.label} ({d.width}x{d.height}){d.primary ? ' · Principal' : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label className="flex items-center gap-1"><input type="checkbox" checked={s.enabled} onChange={(e) => updateScreen(s.id, { enabled: e.target.checked })} /> Ativa</label>
              </div>
              <div className="mt-3">
                <div className="mb-1 text-xs text-white/50">Fundo de espera</div>
                <div className="flex flex-wrap gap-2">
                  {BACKGROUND_PRESETS.map((p) => (
                    <button key={p.name} title={p.name} onClick={() => setBackground(s.id, p.bg)}
                      className={`h-9 w-16 rounded-md border ${s.background.value === p.bg.value ? 'border-accent ring-1 ring-accent' : 'border-line'}`}
                      style={p.bg.type === 'logo' ? { background: 'center / cover url(./logo.png)' } : { background: p.bg.value }} />
                  ))}
                </div>
              </div>
            </div>
          ))}
          <div className="flex gap-2">
            <button className="btn flex-1" onClick={addScreen}><Plus size={14} /> Adicionar tela</button>
            {isElectron && (
              <button className="btn btn-primary" onClick={() => void detectScreens()}>
                <RefreshCw size={14} /> Detectar monitores ({displays.length})
              </button>
            )}
          </div>
          {!isElectron && (
            <p className="text-xs text-white/35">No app desktop (Electron), as telas são detectadas automaticamente a partir dos monitores/projetores conectados.</p>
          )}
        </div>
      )}

      {tab === 'groups' && (
        <div className="space-y-3">
          {groups.map((g) => (
            <div key={g.id} className="rounded-xl border border-line bg-panel2 p-3">
              <div className="flex gap-2">
                <input className="input" value={g.name} onChange={(e) => saveGroup({ ...g, name: e.target.value })} />
                <button className="btn btn-danger" onClick={() => removeGroup(g.id)}><Trash2 size={14} /></button>
              </div>
              <div className="mt-2 flex flex-wrap gap-3 text-sm">
                {screens.filter((s) => s.role === 'projection').map((s) => (
                  <label key={s.id} className="flex items-center gap-1.5">
                    <input type="checkbox" checked={g.screenIds.includes(s.id)}
                      onChange={(e) => saveGroup({ ...g, screenIds: e.target.checked ? [...g.screenIds, s.id] : g.screenIds.filter((x) => x !== s.id) })} />
                    {s.name}
                  </label>
                ))}
              </div>
            </div>
          ))}
          <button className="btn w-full" onClick={() => saveGroup({ id: `g-${Math.random().toString(36).slice(2, 7)}`, name: 'Novo grupo', screenIds: [] })}><Plus size={14} /> Novo grupo</button>
        </div>
      )}
    </Modal>
  )
}
