import { useState } from 'react'
import { Check, ChevronDown, Eraser, FileText, Film, Image as ImageIcon, Minus, Presentation, Repeat, Upload } from 'lucide-react'
import type { MediaItem, MediaKind } from '@/shared/types'
import { sortLibraryUserFirst } from '@/shared/seed'
import { Popover } from './ui'
import { PdfSlide } from './PdfSlide'

export const CLEAR_VALUE = '__clear__'

const TABS: { kind: MediaKind; label: string; icon: typeof Film }[] = [
  { kind: 'slide', label: 'Slides', icon: Presentation },
  { kind: 'video', label: 'Vídeos', icon: Film },
  { kind: 'image', label: 'Imagens', icon: ImageIcon }
]

function MiniThumb({ m }: { m: MediaItem }) {
  const Icon = m.kind === 'video' ? Film : m.kind === 'image' ? ImageIcon : m.kind === 'slide' ? Presentation : FileText
  return (
    <div className="relative grid h-7 w-11 shrink-0 place-items-center overflow-hidden rounded ring-1 ring-white/10" style={{ background: m.gradient }}>
      {m.src && m.kind === 'image' && <img src={m.src} alt="" className="absolute inset-0 h-full w-full object-cover" />}
      {m.src && m.kind === 'slide' && <PdfSlide src={m.src} pageIndex={0} maxWidth={160} className="absolute inset-0 h-full w-full object-cover" />}
      {m.src && m.kind === 'video' && <video src={m.src} preload="metadata" muted className="absolute inset-0 h-full w-full object-cover" />}
      {!m.src && <Icon size={12} strokeWidth={1.75} className="relative text-white/90" aria-hidden />}
    </div>
  )
}

interface Props {
  value: string
  library: MediaItem[]
  onChange: (value: string) => void
  onImport: () => void
  ariaLabel: string
  /** Se false, oculta "Manter atual" e "Limpar tela" (ex.: ao escolher mídia inicial de um novo passo). */
  allowScreenActions?: boolean
  align?: 'left' | 'right'
  triggerClassName?: string
}

export function MediaPicker({
  value,
  library,
  onChange,
  onImport,
  ariaLabel,
  allowScreenActions = true,
  align = 'right',
  triggerClassName = '!py-1'
}: Props) {
  const selected = library.find((m) => m.id === value)
  const [tab, setTab] = useState<MediaKind>(selected?.kind ?? 'video')

  const triggerLabel =
    value === CLEAR_VALUE
      ? 'Limpar tela'
      : selected
        ? selected.title.replace(/\.\w+$/, '')
        : allowScreenActions
          ? 'Manter atual'
          : 'Escolher mídia…'

  const items = sortLibraryUserFirst(library.filter((m) => m.kind === tab))

  return (
    <Popover
      align={align}
      trigger={(toggle) => (
        <button
          type="button"
          aria-label={ariaLabel}
          aria-haspopup="menu"
          onClick={() => {
            if (selected) setTab(selected.kind)
            toggle()
          }}
          className={`input flex items-center justify-between gap-2 text-left text-xs ${triggerClassName}`}
        >
          <span className={`truncate ${!selected && value !== CLEAR_VALUE ? 'text-muted' : 'text-fg'}`}>
            {triggerLabel}
          </span>
          <ChevronDown size={13} strokeWidth={1.75} className="shrink-0 text-subtle" aria-hidden />
        </button>
      )}
    >
      {(close) => (
        <div className="w-72 p-1">
          {/* Abas clicáveis da biblioteca */}
          <div role="tablist" aria-label="Categorias da biblioteca" className="mb-2 grid grid-cols-3 gap-1 rounded-lg bg-bg p-1">
            {TABS.map((t) => {
              const Icon = t.icon
              const active = tab === t.kind
              return (
                <button
                  key={t.kind}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(t.kind)}
                  className={`flex flex-col items-center gap-0.5 rounded-md border py-1 text-[10px] transition-colors ${
                    active ? 'border-line2 bg-panel3 font-semibold text-white' : 'border-transparent text-muted hover:text-white'
                  }`}
                >
                  <Icon size={12} strokeWidth={1.75} aria-hidden />
                  <span>{t.label}</span>
                </button>
              )
            })}
          </div>

          {/* Lista da aba selecionada */}
          <div className="max-h-52 space-y-0.5 overflow-auto pr-0.5">
            {items.map((m) => {
              const isSelected = m.id === value
              return (
                <button
                  key={m.id}
                  type="button"
                  role="menuitem"
                  onClick={() => { onChange(m.id); close() }}
                  className={`menu-item !py-1.5 ${isSelected ? 'bg-panel3 text-white' : ''}`}
                >
                  <MiniThumb m={m} />
                  <span className="min-w-0 flex-1 truncate text-xs">{m.title}</span>
                  {m.loop && <Repeat size={11} strokeWidth={2} className="shrink-0 text-accent2" aria-label="Loop" />}
                  {isSelected && <Check size={13} strokeWidth={2} className="shrink-0 text-white" aria-hidden />}
                </button>
              )
            })}
            {items.length === 0 && (
              <p className="py-5 text-center text-xs text-subtle">Nenhum item nesta aba.</p>
            )}
          </div>

          {/* Ações rápidas */}
          <div className="mt-2 space-y-0.5 border-t border-line pt-1.5">
            <button
              type="button"
              role="menuitem"
              className="menu-item text-accent2"
              onClick={() => { close(); onImport() }}
            >
              <Upload size={13} strokeWidth={1.75} /> Importar slide (PDF / PPTX), vídeo ou imagem…
            </button>
            {allowScreenActions && (
              <div className="grid grid-cols-2 gap-1 pt-0.5">
                <button
                  type="button"
                  role="menuitem"
                  className={`menu-item justify-center text-xs ${value === '' ? 'bg-panel3 text-white' : 'text-muted'}`}
                  onClick={() => { onChange(''); close() }}
                >
                  <Minus size={12} strokeWidth={1.75} /> Manter atual
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className={`menu-item justify-center text-xs ${value === CLEAR_VALUE ? 'bg-panel3 text-white' : 'text-muted'}`}
                  onClick={() => { onChange(CLEAR_VALUE); close() }}
                >
                  <Eraser size={12} strokeWidth={1.75} /> Limpar tela
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </Popover>
  )
}
