import { useRef, useState } from 'react'
import { FileText, Film, GripVertical, Image as ImageIcon, ListPlus, Plus, Presentation, Search, Send, Type } from 'lucide-react'
import type { MediaItem, MediaKind, ScreenTarget } from '@/shared/types'
import { isElectron, kindLabel, targetLabel, useHub } from '@/store/hub'
import { Modal, Popover } from '@/components/ui'

const TABS: { kind: MediaKind; label: string; icon: typeof Film }[] = [
  { kind: 'slide', label: 'Slides', icon: Presentation },
  { kind: 'video', label: 'Vídeos', icon: Film },
  { kind: 'image', label: 'Imagens', icon: ImageIcon },
  { kind: 'text', label: 'Textos', icon: Type }
]

function SendMenu({ media, close }: { media: MediaItem; close: () => void }) {
  const screens = useHub((s) => s.screens).filter((x) => x.role === 'projection' && x.enabled)
  const groups = useHub((s) => s.groups)
  const send = useHub((s) => s.send)
  const go = (t: ScreenTarget) => { send(media.id, t); close() }
  return (
    <div className="text-sm">
      <div className="px-2 py-1 text-[11px] uppercase tracking-wide text-white/40">Enviar para</div>
      <button className="menu-item" onClick={() => go({ type: 'all' })}>Todas as telas</button>
      {screens.map((s) => <button key={s.id} className="menu-item" onClick={() => go({ type: 'screen', screenId: s.id })}>{s.name}</button>)}
      {groups.map((g) => <button key={g.id} className="menu-item" onClick={() => go({ type: 'group', groupId: g.id })}>Grupo · {g.name}</button>)}
    </div>
  )
}

function Thumb({ m }: { m: MediaItem }) {
  const Icon = m.kind === 'video' ? Film : m.kind === 'text' ? FileText : m.kind === 'image' ? ImageIcon : Presentation
  return (
    <div className="relative grid h-11 w-16 shrink-0 place-items-center overflow-hidden rounded-md" style={{ background: m.gradient }}>
      {m.src && (m.kind === 'image' || m.kind === 'slide') && <img src={m.src} className="absolute inset-0 h-full w-full object-cover" />}
      {m.src && m.kind === 'slide' && <div className="absolute inset-0 bg-black/35" />}
      {m.src && m.kind === 'video' && <video src={m.src} className="absolute inset-0 h-full w-full object-cover" muted />}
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
        <input className="input" placeholder="Título (ex.: Juramento, Letra, Homenagem)" value={title} onChange={(e) => setTitle(e.target.value)} />
        <textarea className="input h-48 resize-none" placeholder={'Cole o texto aqui.\nUma linha em branco separa os slides.'} value={raw} onChange={(e) => setRaw(e.target.value)} />
        <p className="text-xs text-white/40">{raw.split(/\n\s*\n/).filter((x) => x.trim()).length} slide(s)</p>
        <button className="btn btn-primary w-full" disabled={!title.trim() || !raw.trim()} onClick={() => { addText(title.trim(), raw); onClose() }}>Criar texto</button>
      </div>
    </Modal>
  )
}

export function Library() {
  const library = useHub((s) => s.library)
  const send = useHub((s) => s.send)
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

  const items = library.filter((m) => m.kind === tab && m.title.toLowerCase().includes(q.toLowerCase()))
  const tabLabel = TABS.find((t) => t.kind === tab)!.label

  return (
    <section className="panel flex min-h-0 flex-col p-3">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="px-1 font-semibold">Biblioteca</h2>
        <Popover trigger={(t) => <button className="btn btn-primary" onClick={t}><Plus size={14} /> Adicionar</button>}>
          {(close) => (
            <div className="text-sm">
              <button className="menu-item" onClick={() => { close(); if (isElectron) void importDialog(); else fileRef.current?.click() }}>Importar vídeos / imagens…</button>
              <button className="menu-item" onClick={() => { setNewText(true); close() }}>Novo texto…</button>
            </div>
          )}
        </Popover>
        <input ref={fileRef} type="file" multiple accept="video/*,image/*" hidden onChange={(e) => { if (e.target.files) void importFiles(e.target.files); e.target.value = '' }} />
      </div>

      <div className="mb-3 grid grid-cols-4 gap-1 rounded-xl bg-bg p-1">
        {TABS.map((t) => (
          <button key={t.kind} onClick={() => setTab(t.kind)} className={`rounded-lg px-2 py-1.5 text-xs transition ${tab === t.kind ? 'bg-accent font-semibold text-white' : 'text-white/60 hover:text-white'}`}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="relative mb-3">
        <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
        <input className="input pl-9" placeholder={`Buscar em ${tabLabel}…`} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      <div className="-mr-1 min-h-0 flex-1 space-y-1.5 overflow-auto pr-1">
        {items.map((m) => (
          <div
            key={m.id}
            draggable
            onDragStart={(e) => { e.dataTransfer.setData('application/hub-media', m.id); e.dataTransfer.effectAllowed = 'copy' }}
            onDoubleClick={() => send(m.id, defaultTarget)}
            title="Arraste para uma tela ou para o roteiro · duplo clique envia para o destino padrão"
            className="group flex cursor-grab items-center gap-3 rounded-xl border border-transparent bg-panel2 p-2 hover:border-line active:cursor-grabbing"
          >
            <GripVertical size={14} className="text-white/20" />
            <Thumb m={m} />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium">{m.title}</div>
              <div className="text-xs text-white/40">
                {kindLabel(m.kind)}
                {m.pages ? ` · ${m.pages.length} pág.` : ''}{m.texts ? ` · ${m.texts.length} slide(s)` : ''}
                {m.durationSec ? ` · ${Math.floor(m.durationSec / 60)}:${String(Math.round(m.durationSec % 60)).padStart(2, '0')}` : ''}
              </div>
            </div>
            <div className="flex gap-1 opacity-0 transition group-hover:opacity-100">
              <button className="btn !p-1.5" title="Adicionar ao roteiro" onClick={() => addToRundown(m.id)}><ListPlus size={14} /></button>
              <Popover trigger={(t) => <button className="btn !p-1.5" title="Enviar para…" onClick={t}><Send size={14} /></button>}>
                {(close) => <SendMenu media={m} close={close} />}
              </Popover>
            </div>
          </div>
        ))}
        {items.length === 0 && <p className="py-8 text-center text-sm text-white/30">Nada por aqui ainda.</p>}
      </div>

      <p className="mt-2 px-1 text-xs text-white/35">
        {items.length} itens · duplo clique → {targetLabel({ screens, groups }, defaultTarget)}
      </p>
      {newText && <NewTextModal onClose={() => setNewText(false)} />}
    </section>
  )
}
