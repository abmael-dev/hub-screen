import { useRef, useState } from 'react'
import { Check, Film, GripVertical, Image as ImageIcon, ListPlus, PanelLeftClose, Presentation, Repeat, Search, SendHorizontal, Trash2, Upload } from 'lucide-react'
import type { MediaItem, MediaKind, ScreenTarget } from '@/shared/types'
import { isElectron, kindLabel, targetLabel, useHub } from '@/store/hub'
import { Popover } from '@/components/ui'
import { PdfSlide } from '@/components/PdfSlide'

const TABS: { kind: MediaKind; label: string; icon: typeof Film }[] = [
  { kind: 'slide', label: 'Slides', icon: Presentation },
  { kind: 'video', label: 'Vídeos', icon: Film },
  { kind: 'image', label: 'Imagens', icon: ImageIcon }
]

function SendMenu({ media, close }: { media: MediaItem; close: () => void }) {
  const screens = useHub((s) => s.screens).filter((x) => x.role === 'projection' && x.enabled)
  const groups = useHub((s) => s.groups)
  const send = useHub((s) => s.send)
  const go = (t: ScreenTarget) => { send(media.id, t); close() }
  return (
    <div className="text-sm">
      <div className="menu-label">Enviar para</div>
      <button role="menuitem" className="menu-item" onClick={() => go({ type: 'all' })}>Todas as telas</button>
      {screens.map((s) => <button role="menuitem" key={s.id} className="menu-item" onClick={() => go({ type: 'screen', screenId: s.id })}>{s.name}</button>)}
      {groups.map((g) => <button role="menuitem" key={g.id} className="menu-item" onClick={() => go({ type: 'group', groupId: g.id })}>Grupo · {g.name}</button>)}
    </div>
  )
}

function Thumb({ m }: { m: MediaItem }) {
  const Icon = m.kind === 'video' ? Film : m.kind === 'image' ? ImageIcon : Presentation
  return (
    <div className="relative grid h-11 w-[4.5rem] shrink-0 place-items-center overflow-hidden rounded-md ring-1 ring-white/5" style={{ background: m.gradient }}>
      {m.src && m.kind === 'image' && <img src={m.src} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />}
      {m.src && m.kind === 'slide' && <PdfSlide src={m.src} pageIndex={0} maxWidth={200} className="absolute inset-0 h-full w-full object-cover" />}
      {m.src && m.kind === 'video' && <video src={m.src} preload="metadata" className="absolute inset-0 h-full w-full object-cover" muted />}
      {!m.src && <Icon size={16} className="relative text-white/90 drop-shadow" />}
    </div>
  )
}

export function Library({ onCollapse }: { onCollapse?: () => void }) {
  const library = useHub((s) => s.library)
  const importing = useHub((s) => s.importing)
  const recentMediaIds = useHub((s) => s.recentMediaIds)
  const send = useHub((s) => s.send)
  const removeMedia = useHub((s) => s.removeMedia)
  const addToRundown = useHub((s) => s.addToRundown)
  const importFiles = useHub((s) => s.importFiles)
  const importDialog = useHub((s) => s.importDialog)
  const defaultTarget = useHub((s) => s.defaultTarget)
  const screens = useHub((s) => s.screens)
  const groups = useHub((s) => s.groups)
  const [tab, setTab] = useState<MediaKind>('video')
  const [q, setQ] = useState('')
  const [fileDropOver, setFileDropOver] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const items = library.filter((m) => m.kind === tab && m.title.toLowerCase().includes(q.toLowerCase()))
  const activeTab = TABS.find((t) => t.kind === tab)!
  const ActiveIcon = activeTab.icon
  const countOf = (k: MediaKind) => library.filter((m) => m.kind === k).length
  const openImport = () => {
    if (isElectron) {
      void importDialog().then((added) => { if (added[0]) setTab(added[0].kind) })
    } else {
      fileRef.current?.click()
    }
  }

  const onDragOver = (e: React.DragEvent) => {
    if (!e.dataTransfer.types.includes('Files')) return
    e.preventDefault()
    e.dataTransfer.dropEffect = 'copy'
    if (!fileDropOver) setFileDropOver(true)
  }

  const onDragLeave = (e: React.DragEvent) => {
    if (e.currentTarget.contains(e.relatedTarget as Node | null)) return
    setFileDropOver(false)
  }

  const onDrop = async (e: React.DragEvent) => {
    setFileDropOver(false)
    if (!e.dataTransfer.files?.length) return
    e.preventDefault()
    const first = e.dataTransfer.files[0]
    if (first) {
      const lower = first.name.toLowerCase()
      if (lower.endsWith('.pdf') || lower.endsWith('.pptx')) setTab('slide')
      else if (first.type.startsWith('video/')) setTab('video')
      else if (first.type.startsWith('image/')) setTab('image')
    }
    const added = await importFiles(e.dataTransfer.files)
    if (added[0]) setTab(added[0].kind)
  }

  return (
    <section
      className={`panel relative flex min-h-0 flex-col p-3 transition-colors ${fileDropOver ? 'ring-2 ring-accent/70' : ''}`}
      aria-label="Biblioteca"
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={(e) => { void onDrop(e) }}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1">
          {onCollapse && (
            <button
              type="button"
              className="btn btn-icon btn-ghost shrink-0"
              title="Recolher biblioteca (Ctrl+B)"
              aria-label="Recolher biblioteca"
              onClick={onCollapse}
            >
              <PanelLeftClose size={15} strokeWidth={1.75} />
            </button>
          )}
          <h2 className="truncate px-1 font-semibold">Biblioteca</h2>
        </div>
        <button className="btn btn-primary shrink-0 !px-2.5 text-xs xl:!px-3 xl:text-sm" onClick={openImport}>
          <Upload size={14} /> Importar
        </button>
        <input
          ref={fileRef}
          type="file"
          multiple
          accept="video/*,image/*,.pdf,.pptx,application/pdf,application/vnd.openxmlformats-officedocument.presentationml.presentation"
          hidden
          onChange={async (e) => {
            if (e.target.files?.length) {
              const first = e.target.files[0]
              if (first) {
                const lower = first.name.toLowerCase()
                if (lower.endsWith('.pdf') || lower.endsWith('.pptx')) setTab('slide')
                else if (first.type.startsWith('video/')) setTab('video')
                else if (first.type.startsWith('image/')) setTab('image')
              }
              const added = await importFiles(e.target.files)
              if (added[0]) setTab(added[0].kind)
            }
            e.target.value = ''
          }}
        />
      </div>

      <div role="tablist" aria-label="Tipo de mídia" className="mb-3 grid grid-cols-3 gap-1 rounded-xl bg-bg p-1">
        {TABS.map((t) => {
          const TabIcon = t.icon
          const active = tab === t.kind
          return (
            <button
              key={t.kind}
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.kind)}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-lg border px-1 py-1.5 text-[11px] transition-colors ${active ? 'border-line2 bg-panel3 font-semibold text-white' : 'border-transparent text-muted hover:bg-panel2 hover:text-white'}`}
            >
              <span className="flex items-center gap-1">
                <TabIcon size={13} strokeWidth={1.75} aria-hidden />
                <span className={`tabular-nums ${active ? 'text-white/80' : 'text-subtle'}`}>{countOf(t.kind)}</span>
              </span>
              <span>{t.label}</span>
            </button>
          )
        })}
      </div>

      <div className="relative mb-3">
        <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle" />
        <input className="input pl-9" type="search" maxLength={80} aria-label={`Buscar em ${activeTab.label}`} placeholder={`Buscar em ${activeTab.label}…`} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      <div className="-mr-1 min-h-0 flex-1 space-y-1.5 overflow-auto pr-1">
        {importing.map((up) => {
          const KindIcon = up.kind === 'video' ? Film : up.kind === 'image' ? ImageIcon : Presentation
          const pct = Math.min(100, Math.max(0, Math.round(up.progress)))
          const done = pct >= 100
          return (
            <div
              key={up.id}
              role="status"
              aria-live="polite"
              className="anim-import-in relative overflow-hidden rounded-xl border border-line2 bg-panel2 p-2 shadow-[0_6px_18px_-8px_rgb(0_0_0/0.6)]"
            >
              <div className="flex items-center gap-2.5">
                {/* Miniatura com preenchimento líquido crescente (estilo Canva) */}
                <div className="relative grid h-11 w-[4.5rem] shrink-0 place-items-center overflow-hidden rounded-md bg-bg ring-1 ring-white/10">
                  <div
                    className="absolute inset-0 origin-bottom transition-transform duration-300 ease-out"
                    style={{ transform: `translateY(${100 - pct}%)` }}
                  >
                    {/* Crista da onda em SVG */}
                    <svg
                      viewBox="0 0 144 12"
                      preserveAspectRatio="none"
                      aria-hidden
                      className="anim-import-wave absolute -top-2 left-0 h-2.5 w-[200%]"
                    >
                      <path
                        d="M0 6 Q 18 0, 36 6 T 72 6 T 108 6 T 144 6 L 144 12 L 0 12 Z"
                        fill={done ? 'rgb(47 210 122 / 0.48)' : 'rgb(70 100 255 / 0.46)'}
                      />
                    </svg>
                    <div
                      className={`h-full w-full ${
                        done ? 'bg-live/40' : 'bg-accent/35'
                      }`}
                    />
                  </div>
                  <div className="relative z-10 flex flex-col items-center justify-center">
                    {done ? (
                      <Check size={15} strokeWidth={2.5} className="text-white drop-shadow" />
                    ) : (
                      <span className="text-[11px] font-semibold tabular-nums text-white drop-shadow">
                        {pct}%
                      </span>
                    )}
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-fg">{up.title}</div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                    <KindIcon size={11} strokeWidth={1.75} className={done ? 'text-live' : 'text-accent2'} aria-hidden />
                    <span className="truncate">{up.stage}</span>
                  </div>
                </div>
              </div>

              {/* Barra hairline determinística na base do card */}
              <div className="absolute inset-x-0 bottom-0 h-[2px] overflow-hidden bg-white/8">
                <div
                  className={`relative h-full w-full origin-left transition-transform duration-300 ease-out ${
                    done ? 'bg-live' : 'bg-accent'
                  }`}
                  style={{ transform: `scaleX(${pct / 100})` }}
                >
                  {!done && (
                    <span
                      aria-hidden
                      className="anim-import-sheen absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/65 to-transparent"
                    />
                  )}
                </div>
              </div>
            </div>
          )
        })}

        {items.map((m) => {
          const justArrived = recentMediaIds.includes(m.id)
          return (
          <div
            key={m.id}
            draggable
            tabIndex={0}
            onDragStart={(e) => { e.dataTransfer.setData('application/hub-media', m.id); e.dataTransfer.effectAllowed = 'copy' }}
            onDoubleClick={() => send(m.id, defaultTarget)}
            onKeyDown={(e) => { if (e.key === 'Enter' && e.target === e.currentTarget) send(m.id, defaultTarget) }}
            title={`${m.title}\nArraste para uma tela ou para o roteiro · duplo clique ou Enter envia para o destino padrão`}
            className={`group relative flex cursor-grab items-center gap-2.5 rounded-xl border border-transparent bg-panel2 p-2 outline-none transition-colors hover:border-line2 focus-visible:border-accent2 active:cursor-grabbing ${justArrived ? 'anim-import-arrived' : ''}`}
          >
            <GripVertical size={14} className="shrink-0 text-white/20 transition-colors group-hover:text-subtle" aria-hidden />
            <Thumb m={m} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium">{m.title}</div>
              <div className="flex items-center gap-1 text-xs text-muted">
                <span>
                  {kindLabel(m.kind)}
                  {m.pages ? ` · ${m.pages.length} pág.` : ''}{m.texts ? ` · ${m.texts.length} bloco(s)` : ''}
                  {m.durationSec ? ` · ${Math.floor(m.durationSec / 60)}:${String(Math.round(m.durationSec % 60)).padStart(2, '0')}` : ''}
                </span>
                {m.loop && (
                  <span className="inline-flex items-center gap-0.5 rounded bg-accent/15 px-1 py-0.2 text-[10px] font-medium text-accent2" title="Repetição ativada">
                    <Repeat size={10} strokeWidth={2} aria-hidden /> loop
                  </span>
                )}
              </div>
            </div>
            <div className="reveal absolute inset-y-0 right-0 flex items-center gap-1 rounded-r-xl bg-gradient-to-l from-panel2 from-70% to-transparent pl-8 pr-2">
              <button
                className="btn btn-icon bg-panel3 hover:text-danger"
                title="Remover da biblioteca"
                aria-label={`Remover ${m.title} da biblioteca`}
                onClick={(e) => { e.stopPropagation(); removeMedia(m.id) }}
              >
                <Trash2 size={14} strokeWidth={1.75} />
              </button>
              <button className="btn btn-icon bg-panel3" title="Adicionar ao roteiro" aria-label={`Adicionar ${m.title} ao roteiro`} onClick={() => addToRundown(m.id)}><ListPlus size={14} strokeWidth={1.75} /></button>
              <Popover trigger={(t) => <button className="btn btn-icon bg-panel3" title="Enviar para…" aria-label={`Enviar ${m.title} para…`} aria-haspopup="menu" onClick={t}><SendHorizontal size={14} strokeWidth={1.75} /></button>}>
                {(close) => <SendMenu media={m} close={close} />}
              </Popover>
            </div>
          </div>
          )
        })}

        {items.length === 0 && importing.length === 0 && (
          <div className="flex h-full min-h-[220px] flex-col items-center justify-center rounded-xl border border-dashed border-line px-5 py-8 text-center">
            <div className="mb-3 grid h-10 w-10 place-items-center rounded-xl bg-panel2 text-muted ring-1 ring-line">
              <ActiveIcon size={18} strokeWidth={1.75} aria-hidden />
            </div>
            {q ? (
              <>
                <p className="text-sm font-medium text-white">Nada encontrado</p>
                <p className="mt-1 text-xs text-muted">Nenhum item corresponde a “{q}” em {activeTab.label}.</p>
                <button className="btn btn-ghost mt-3" onClick={() => setQ('')}>Limpar busca</button>
              </>
            ) : tab === 'slide' ? (
              <>
                <p className="text-sm font-medium text-white">Nenhum slide ainda</p>
                <p className="mt-1 max-w-[220px] text-xs leading-relaxed text-muted">Arraste apresentações em PDF ou PPTX para cá ou importe manualmente.</p>
                <button className="btn btn-primary mt-4" onClick={openImport}><Upload size={14} /> Importar slides (PDF / PPTX)</button>
              </>
            ) : (
              <>
                <p className="text-sm font-medium text-white">Nenhum arquivo em {activeTab.label}</p>
                <p className="mt-1 max-w-[210px] text-xs leading-relaxed text-muted">Arraste arquivos do computador para cá ou importe manualmente.</p>
                <button className="btn btn-primary mt-4" onClick={openImport}><Upload size={14} /> Importar arquivos</button>
              </>
            )}
          </div>
        )}
      </div>

      {fileDropOver && (
        <div className="pointer-events-none absolute inset-3 grid place-items-center rounded-xl border-2 border-dashed border-accent bg-panel/90 backdrop-blur-xs">
          <div className="flex flex-col items-center gap-2 text-center">
            <Upload size={22} className="text-accent2" />
            <p className="text-sm font-semibold text-white">Solte para importar na biblioteca</p>
          </div>
        </div>
      )}

      <p className="mt-2 px-1 text-xs text-subtle">
        {items.length} {items.length === 1 ? 'item' : 'itens'} · duplo clique envia para <span className="text-muted">{targetLabel({ screens, groups }, defaultTarget)}</span>
      </p>
    </section>
  )
}
