import { useState } from 'react'
import { ArrowRight, CheckCircle2, Info, Monitor, MonitorOff, Pencil, Plus, RefreshCw } from 'lucide-react'
import { isElectron, useHub } from '@/store/hub'
import type { ScreenConfig } from '@/shared/types'

interface Props {
  onContinue: () => void
}

export function Welcome({ onContinue }: Props) {
  const screens = useHub((s) => s.screens)
  const displays = useHub((s) => s.displays)
  const projectName = useHub((s) => s.projectName)
  const { detectScreens, updateScreen, addScreen, setProjectName } = useHub.getState()
  const [scanning, setScanning] = useState(false)
  const [lastScan, setLastScan] = useState<string | null>(null)

  const runDetect = async () => {
    setScanning(true)
    try {
      await detectScreens()
      await new Promise((r) => setTimeout(r, 350))
      const count = isElectron ? useHub.getState().displays.length : useHub.getState().screens.filter((s) => s.enabled).length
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
      return d ? { label: `Conectada · ${d.label}`, connected: true } : { label: 'Desconectada', connected: false }
    }
    return { label: 'Conectada', connected: true }
  }

  const connectedCount = screens.filter((s) => getStatus(s).connected).length

  return (
    <div className="grid h-full w-full place-items-center overflow-auto bg-bg p-6">
      <div className="grid w-full max-w-5xl gap-5 md:grid-cols-[1fr_1.2fr]">
        {/* Card esquerdo: Bem-vindo + Detectar telas + Dicas */}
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
              <span className="label">Nome do evento / apresentação</span>
              <input
                className="input"
                maxLength={120}
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="Ex.: Formatura de Engenharia 2026"
              />
            </label>

            <button
              className="btn btn-primary w-full !py-2.5 text-sm"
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
              <li>Arraste slides, vídeos ou textos para escolher qual tela exibe cada conteúdo</li>
            </ul>
          </div>
        </section>

        {/* Card direito: Telas detectadas */}
        <section className="panel flex flex-col p-6" aria-label="Telas detectadas">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold">Telas detectadas</h2>
              <p className="text-xs text-muted">
                <span className="tabular-nums">{connectedCount} de {screens.length}</span> {screens.length === 1 ? 'tela pronta' : 'telas prontas'}
                {isElectron ? ` · ${displays.length} monitor(es) no sistema` : ''}
              </p>
            </div>
            <button className="btn" disabled={scanning} onClick={() => void runDetect()}>
              <RefreshCw size={14} className={scanning ? 'animate-spin' : ''} /> Atualizar telas
            </button>
          </div>

          <div className="min-h-0 flex-1 space-y-2.5 overflow-auto pr-1">
            {screens.map((s) => {
              const st = getStatus(s)
              return (
                <div
                  key={s.id}
                  className={`flex flex-wrap items-center gap-3 rounded-xl border p-3 transition-colors ${
                    st.connected ? 'border-line bg-panel2' : 'border-line/60 bg-bg/60 opacity-65'
                  }`}
                >
                  <div
                    className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${
                      st.connected ? 'bg-panel3 text-fg' : 'bg-white/5 text-subtle'
                    }`}
                  >
                    {st.connected ? <Monitor size={18} aria-hidden /> : <MonitorOff size={18} aria-hidden />}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="group/name flex min-w-0 items-center gap-1.5 rounded-md border border-transparent px-1.5 py-0.5 -ml-1.5 transition-colors hover:border-line2 hover:bg-bg/60 focus-within:border-accent/60 focus-within:bg-bg">
                        <input
                          type="text"
                          maxLength={60}
                          aria-label={`Nome da tela ${s.name}`}
                          placeholder="Nome da tela"
                          value={s.name}
                          onChange={(e) => updateScreen(s.id, { name: e.target.value })}
                          className="w-36 min-w-0 bg-transparent text-sm font-semibold text-white outline-none placeholder:text-subtle sm:w-44"
                        />
                        <Pencil size={12} strokeWidth={1.75} className="shrink-0 text-subtle opacity-60 transition-opacity group-hover/name:opacity-100 group-focus-within/name:text-accent2 group-focus-within/name:opacity-100" aria-hidden />
                      </label>
                      <span className="text-xs tabular-nums text-muted">
                        {st.connected ? `${s.width}×${s.height}` : 'Desconectada'}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                          st.connected ? 'bg-live/15 text-live' : 'bg-white/10 text-muted'
                        }`}
                      >
                        {st.label}
                      </span>
                    </div>
                    <div className="mt-0.5 truncate text-xs text-muted">{s.description}</div>
                  </div>

                  {isElectron && (
                    <select
                      aria-label={`Monitor físico para ${s.name}`}
                      className="input !w-auto !py-1 text-xs"
                      value={s.displayId ?? ''}
                      onChange={(e) => {
                        const val = e.target.value ? Number(e.target.value) : undefined
                        const d = displays.find((x) => x.id === val)
                        updateScreen(s.id, {
                          displayId: val,
                          enabled: true,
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
                  )}

                  <label className="flex cursor-pointer items-center gap-1.5 text-xs text-muted">
                    <input
                      type="checkbox"
                      checked={s.enabled}
                      onChange={(e) => updateScreen(s.id, { enabled: e.target.checked })}
                    />
                    Ativa
                  </label>
                </div>
              )
            })}
          </div>

          <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
            <button className="btn" onClick={addScreen}>
              <Plus size={14} strokeWidth={1.75} /> Adicionar tela
            </button>
            <button className="btn btn-primary !px-5 !py-2.5 text-sm" onClick={onContinue}>
              Abrir apresentação <ArrowRight size={15} />
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}
