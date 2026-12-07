import { useRef, useState } from 'react'
import { FileText, Film, GripVertical, Image as ImageIcon, ListPlus, Plus, Presentation, Repeat, Search, SendHorizontal, Trash2, Type, Upload } from 'lucide-react'
import type { MediaItem, MediaKind, ScreenTarget } from '@/shared/types'
import { BUILTIN_MEDIA_IDS, sortLibraryUserFirst } from '@/shared/seed'
import { isElectron, kindLabel, targetLabel, useHub } from '@/store/hub'
import { Modal, Popover } from '@/components/ui'

const BUILTIN_IDS = BUILTIN_MEDIA_IDS

const TABS: { kind: MediaKind; label: string; icon: typeof Film }[] = [
  { kind: 'slide', label: 'Slides', icon: Presentation },
  { kind: 'video', label: 'Vídeos', icon: Film },
  { kind: 'image', label: 'Imagens', icon: ImageIcon },
  { kind: 'text', label: 'Textos', icon: FileText }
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
  const Icon = m.kind === 'video' ? Film : m.kind === 'text' ? FileText : m.kind === 'image' ? ImageIcon : Presentation
  return (
    <div className="relative grid h-11 w-[4.5rem] shrink-0 place-items-center overflow-hidden rounded-md ring-1 ring-white/5" style={{ background: m.gradient }}>
      {m.src && (m.kind === 'image' || m.kind === 'slide') && <img src={m.src} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />}
      {m.src && m.kind === 'slide' && <div className="absolute inset-0 bg-black/35" />}
      {m.src && m.kind === 'video' && <video src={m.src} preload="metadata" className="absolute inset-0 h-full w-full object-cover" muted />}
      {(!m.src || m.kind === 'slide') && <Icon size={16} className="relative text-white/90 drop-shadow" />}
    </div>
  )
}

function NewTextModal({ onClose }: { onClose: () => void }) {
  const addText = useHub((s) => s.addText)
  const [title, setTitle] = useState('')
  const [raw, setRaw] = useState('')
  return (
    <Modal title="Novo texto" onClose={onClose}>
      <div className="space-y-3">
        <input className="input" maxLength={120} placeholder="Título (ex.: Juramento, Letra, Homenagem)" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
        <textarea className="input h-48 resize-none" maxLength={20000} placeholder={'Cole o texto aqui.\nUma linha em branco separa os slides.'} value={raw} onChange={(e) => setRaw(e.target.value)} />
        <p className="text-xs text-muted">{raw.split(/\n\s*\n/).filter((x) => x.trim()).length} slide(s)</p>
        <button className="btn btn-primary w-full" disabled={!title.trim() || !raw.trim()} onClick={() => { addText(title.trim(), raw); onClose() }}>Criar texto</button>
      </div>
    </Modal>
  )
}

export function Library() {
  const library = useHub((s) => s.library)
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
  const [newText, setNewText] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const items = sortLibraryUserFirst(library.filter((m) => m.kind === tab && m.title.toLowerCase().includes(q.toLowerCase())))
  const tabLabel = TABS.find((t) => t.kind === tab)!.label
  const countOf = (k: MediaKind) => library.filter((m) => m.kind === k).length
  const openImport = () => { if (isElectron) void importDialog(); else fileRef.current?.click() }

  return (
    <section className="panel flex min-h-0 flex-col p-3" aria-label="Biblioteca">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="px-1 font-semibold">Biblioteca</h2>
        <Popover trigger={(t) => <button className="btn btn-primary" onClick={t} aria-haspopup="menu"><Plus size={14} /> Adicionar</button>}>
          {(close) => (
            <div className="text-sm">
              <button role="menuitem" className="menu-item" onClick={() => { close(); openImport() }}><Upload size={14} /> Importar vídeos / imagens…</button>
              <button role="menuitem" className="menu-item" onClick={() => { setNewText(true); close() }}><Type size={14} /> Novo texto…</button>
            </div>
          )}
        </Popover>
        <input ref={fileRef} type="file" multiple accept="video/*,image/*" hidden onChange={(e) => { if (e.target.files) void importFiles(e.target.files); e.target.value = '' }} />
      </div>

      <div role="tablist" aria-label="Tipo de mídia" className="mb-3 grid grid-cols-4 gap-1 rounded-xl bg-bg p-1">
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
        <input className="input pl-9" type="search" maxLength={80} aria-label={`Buscar em ${tabLabel}`} placeholder={`Buscar em ${tabLabel}…`} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      <div className="-mr-1 min-h-0 flex-1 space-y-1.5 overflow-auto pr-1">
        {items.map((m) => (
          <div
            key={m.id}
            draggable
            tabIndex={0}
            onDragStart={(e) => { e.dataTransfer.setData('application/hub-media', m.id); e.dataTransfer.effectAllowed = 'copy' }}
            onDoubleClick={() => send(m.id, defaultTarget)}
            onKeyDown={(e) => { if (e.key === 'Enter' && e.target === e.currentTarget) send(m.id, defaultTarget) }}
            title={`${m.title}\nArraste para uma tela ou para o roteiro · duplo clique ou Enter envia para o destino padrão`}
            className="group relative flex cursor-grab items-center gap-2.5 rounded-xl border border-transparent bg-panel2 p-2 outline-none transition-colors hover:border-line2 focus-visible:border-accent2 active:cursor-grabbing"
          >
            <GripVertical size={14} className="shrink-0 text-white/20 transition-colors group-hover:text-subtle" aria-hidden />
            <Thumb m={m} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium">{m.title}</div>
              <div className="flex items-center gap-1 text-xs text-muted">
                <span>
                  {kindLabel(m.kind)}
                  {m.pages ? ` · ${m.pages.length} pág.` : ''}{m.texts ? ` · ${m.texts.length} slide(s)` : ''}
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
              {!BUILTIN_IDS.has(m.id) && (
                <button
                  className="btn btn-icon bg-panel3 hover:text-danger"
                  title="Remover da biblioteca"
                  aria-label={`Remover ${m.title} da biblioteca`}
                  onClick={(e) => { e.stopPropagation(); removeMedia(m.id) }}
                >
                  <Trash2 size={14} strokeWidth={1.75} />
                </button>
              )}
              <button className="btn btn-icon bg-panel3" title="Adicionar ao roteiro" aria-label={`Adicionar ${m.title} ao roteiro`} onClick={() => addToRundown(m.id)}><ListPlus size={14} strokeWidth={1.75} /></button>
              <Popover trigger={(t) => <button className="btn btn-icon bg-panel3" title="Enviar para…" aria-label={`Enviar ${m.title} para…`} aria-haspopup="menu" onClick={t}><SendHorizontal size={14} strokeWidth={1.75} /></button>}>
                {(close) => <SendMenu media={m} close={close} />}
              </Popover>
            </div>
          </div>
        ))}
        {items.length === 0 && (
          <div className="flex flex-col items-center gap-3 px-4 py-10 text-center">
            <p className="text-sm text-muted">
              {q ? `Nada encontrado para “${q}” em ${tabLabel}.` : tab === 'text' ? 'Nenhum texto ainda. Cole letras, juramentos ou avisos e eles viram slides.' : tab === 'slide' ? 'Nenhum slide ainda.' : `Nenhum item em ${tabLabel} ainda. Importe arquivos do computador.`}
            </p>
            {!q && tab === 'text' && <button className="btn" onClick={() => setNewText(true)}><Type size={14} /> Novo texto</button>}
            {!q && (tab === 'video' || tab === 'image') && <button className="btn" onClick={openImport}><Upload size={14} /> Importar arquivos</button>}
            {q && <button className="btn btn-ghost" onClick={() => setQ('')}>Limpar busca</button>}
          </div>
        )}
      </div>

      <p className="mt-2 px-1 text-xs text-subtle">
        {items.length} {items.length === 1 ? 'item' : 'itens'} · duplo clique envia para <span className="text-muted">{targetLabel({ screens, groups }, defaultTarget)}</span>
      </p>
      {newText && <NewTextModal onClose={() => setNewText(false)} />}
    </section>
  )
}
