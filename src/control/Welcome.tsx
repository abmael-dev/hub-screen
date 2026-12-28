import { useState } from 'react'
import { Check, CheckCircle2, Info, Monitor, MonitorOff, Plus, RefreshCw } from 'lucide-react'
import { LIMITS, uid } from '@/shared/engine'
import { SEED_SCREENS } from '@/shared/seed'
import type { ScreenConfig } from '@/shared/types'
import { isElectron, useHub } from '@/store/hub'

interface Props {
  onContinue: () => void
  onProjectRenamed?: (name: string) => void
}

export function Welcome({ onContinue, onProjectRenamed }: Props) {
  const savedScreens = useHub((s) => s.screens)
  const savedProjectName = useHub((s) => s.projectName)
  const displays = useHub((s) => s.displays)
  const { detectScreens, applySettings } = useHub.getState()

  // Rascunho local: só salva ao clicar em "Salvar e voltar"
  const [draftName, setDraftName] = useState(savedProjectName)
  const [draftScreens, setDraftScreens] = useState<ScreenConfig[]>(() =>
    savedScreens.map((s) => ({ ...s, background: { ...s.background } }))
  )
  const [scanning, setScanning] = useState(false)
  const [lastScan, setLastScan] = useState<string | null>(null)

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

  const runDetect = async () => {
    setScanning(true)
    try {
      await detectScreens()
      await new Promise((r) => setTimeout(r, 350))
      const count = isElectron
        ? useHub.getState().displays.length
        : draftScreens.filter((s) => s.enabled).length
      setLastScan(`${count} ${count === 1 ? 'saída detectada' : 'saídas detectadas'} agora`)
    } finally {
      setScanning(false)
    }
  }

  const getStatus = (s: ScreenConfig) => {
    if (!s.enabled) return { label: 'Desconectada', connected: false }
    if (isElectron) {
      if (s.displayId == null) return { label: 'Janela flutuante', connected: true }
      const d = displays.find((x) => x.id === s.displayId)
      if (!d) return { label: 'Desconectada', connected: false }
      return {
        label: d.primary ? `Conectada · ${d.label} (Principal)` : `Conectada · ${d.label}`,
        connected: true
      }
    }
    return { label: 'Conectada', connected: true }
  }

  const handleSave = () => {
    const nextName = draftName.trim() || savedProjectName
    applySettings(draftScreens, undefined, nextName)
    if (nextName !== savedProjectName) onProjectRenamed?.(nextName)
    onContinue()
  }

  const connectedCount = draftScreens.filter((s) => getStatus(s).connected).length
  const nearLimit = draftName.length >= LIMITS.projectName - 6

  return (
    <div className="grid h-full w-full place-items-center overflow-auto bg-bg p-6">
      <div className="grid w-full max-w-5xl gap-5 md:grid-cols-[1fr_1.2fr]">
        {/* Card esquerdo: Configurar telas + Detectar + Dicas */}
        <section className="panel flex flex-col justify-between p-6" aria-label="Configuração inicial">
          <div>
            <div className="mb-5 flex items-center gap-3">
              <img src="./favicon.png" alt="" className="h-10 w-10 object-contain" />
              <div>
                <h1 className="text-xl font-bold leading-tight">Configurar telas</h1>
                <p className="mt-0.5 text-xs text-muted">Conecte seus projetores e gerencie suas saídas</p>
              </div>
            </div>

            <label className="mb-4 block">
              <div className="mb-1 flex items-center justify-between px-0.5">
                <span className="text-xs text-muted">Nome do evento / apresentação</span>
                <span className={`text-[11px] tabular-nums ${nearLimit ? 'text-accent2' : 'text-subtle'}`}>
                  {draftName.length}/{LIMITS.projectName}
                </span>
              </div>
              <input
                className="input"
                maxLength={LIMITS.projectName}
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="Ex.: Formatura de Engenharia 2026"
              />
            </label>

            <button
              className="btn w-full !py-2.5 text-sm"
              disabled={scanning}
              onClick={() => void runDetect()}
            >
              <RefreshCw size={15} className={scanning ? 'animate-spin' : ''} />
              {scanning ? 'Detectando telas…' : 'Detectar telas'}
            </button>

            {lastScan && (
              <p role="status" aria-live="polite" className="mt-2.5 flex items-center justify-center gap-1.5 text-xs text-live">
                <CheckCircle2 size={13} aria-hidden /> {lastScan}
              </p>
            )}
          </div>

          <div className="mt-6 rounded-xl border border-line bg-panel2 p-4">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-fg">
              <Info size={14} strokeWidth={1.75} className="text-muted" aria-hidden /> Dicas de uso
            </div>
            <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-muted">
              <li>Conecte os cabos HDMI antes de abrir o aplicativo</li>
              <li>Use <kbd>Esc</kbd> para limpar (voltar ao fundo) ou <kbd>B</kbd> para tela preta</li>
              <li>Arraste slides, vídeos ou textos para qualquer área do card da tela</li>
            </ul>
          </div>
        </section>

        {/* Card direito: Telas detectadas */}
        <section className="panel flex flex-col p-6" aria-label="Telas detectadas">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold">Telas detectadas</h2>
              <p className="text-xs text-muted">
                <span className="tabular-nums">{connectedCount} de {draftScreens.length}</span> {draftScreens.length === 1 ? 'tela pronta' : 'telas prontas'}
                {isElectron ? ` · ${displays.length} ${displays.length === 1 ? 'monitor detectado' : 'monitores detectados'}` : ''}
              </p>
            </div>
            <button className="btn" disabled={scanning} onClick={() => void runDetect()}>
              <RefreshCw size={14} className={scanning ? 'animate-spin' : ''} /> Atualizar telas
            </button>
          </div>

          <div className="min-h-0 flex-1 space-y-2.5 overflow-auto pr-1">
            {draftScreens.map((s) => {
              const st = getStatus(s)
              return (
                <div
                  key={s.id}
                  className={`rounded-xl border p-3.5 transition-colors ${
                    st.connected ? 'border-line bg-panel2' : 'border-line/60 bg-bg/60 opacity-65'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${
                        st.connected ? 'bg-panel3 text-fg' : 'bg-white/5 text-subtle'
                      }`}
                    >
                      {st.connected ? <Monitor size={18} aria-hidden /> : <MonitorOff size={18} aria-hidden />}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-white">{s.name}</span>
                          <span className="text-xs tabular-nums text-muted">
                            {st.connected ? `${s.width}×${s.height}` : 'Desconectada'}
                          </span>
                          <span
                            className={`whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                              st.connected ? 'bg-live/15 text-live' : 'bg-white/10 text-muted'
                            }`}
                          >
                            {st.label}
                          </span>
                        </div>
                        <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-xs text-muted">
                          <input
                            type="checkbox"
                            checked={s.enabled}
                            onChange={(e) => patchScreen(s.id, { enabled: e.target.checked })}
                          />
                          Ativa
                        </label>
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs text-muted">{s.description}</p>
                        {isElectron && (() => {
                          const hasStaleDisplay = s.displayId != null && !displays.some((d) => d.id === s.displayId)
                          return (
                            <select
                              aria-label={`Monitor físico para ${s.name}`}
                              className="input !w-auto !py-1 text-xs"
                              value={s.displayId ?? ''}
                              onChange={(e) => {
                                const val = e.target.value ? Number(e.target.value) : undefined
                                const d = displays.find((x) => x.id === val)
                                patchScreen(s.id, {
                                  displayId: val,
                                  enabled: true,
                                  ...(d ? { width: d.width, height: d.height } : {})
                                })
                              }}
                            >
                              {hasStaleDisplay && (
                                <option value={s.displayId}>Monitor desconectado</option>
                              )}
                              <option value="">Janela flutuante</option>
                              {displays.map((d) => (
                                <option key={d.id} value={d.id}>
                                  {d.label} ({d.width}×{d.height}){d.primary ? ' · Principal (Monitor 1)' : ''}
                                </option>
                              ))}
                            </select>
                          )
                        })()}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <button className="btn" disabled={atMaxScreens} title={atMaxScreens ? `Limite máximo de ${LIMITS.maxScreens} telas atingido` : 'Adicionar nova tela'} onClick={addDraftScreen}>
              <Plus size={14} strokeWidth={1.75} /> {atMaxScreens ? `Limite de ${LIMITS.maxScreens} telas` : 'Adicionar tela'}
            </button>
            <div className="flex items-center gap-2">
              <button className="btn" onClick={onContinue}>Cancelar</button>
              <button className="btn btn-primary !px-4" onClick={handleSave}>
                <Check size={14} strokeWidth={2} /> Salvar e voltar
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
