import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import type { ScreenTarget } from '@/shared/types'
import { useHub } from '@/store/hub'

export function encodeTarget(t: ScreenTarget): string {
  return t.type === 'all' ? 'all' : t.type === 'screen' ? `screen:${t.screenId}` : `group:${t.groupId}`
}
export function decodeTarget(v: string): ScreenTarget {
  if (v === 'all') return { type: 'all' }
  const [type, id] = v.split(':')
  return type === 'screen' ? { type: 'screen', screenId: id } : { type: 'group', groupId: id }
}

/** Seletor nativo de destino (tela / grupo / todas). */
export function TargetSelect({ value, onChange, className = '' }: { value: ScreenTarget; onChange: (t: ScreenTarget) => void; className?: string }) {
  const screens = useHub((s) => s.screens)
  const groups = useHub((s) => s.groups)
  return (
    <select
      className={`rounded-md border border-line bg-bg px-2 py-1 text-xs text-white outline-none transition-colors hover:border-line2 focus:border-accent ${className}`}
      value={encodeTarget(value)}
      onClick={(e) => e.stopPropagation()}
      onChange={(e) => onChange(decodeTarget(e.target.value))}
    >
      <option value="all">Todas as telas</option>
      <optgroup label="Telas">
        {screens.filter((s) => s.role === 'projection').map((s) => <option key={s.id} value={`screen:${s.id}`}>{s.name}</option>)}
      </optgroup>
      {groups.length > 0 && (
        <optgroup label="Grupos">
          {groups.map((g) => <option key={g.id} value={`group:${g.id}`}>{g.name}</option>)}
        </optgroup>
      )}
    </select>
  )
}

/**
 * Menu flutuante. Usa position: fixed para não ser cortado por listas com rolagem.
 * Fecha com clique fora, Esc, rolagem ou redimensionamento.
 */
export function Popover({ trigger, children, align = 'right', className = '' }: { trigger: (toggle: () => void) => ReactNode; children: (close: () => void) => ReactNode; align?: 'left' | 'right'; className?: string }) {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState<{ top: number; left?: number; right?: number } | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (!open || !ref.current) { setPos(null); return }
    const r = ref.current.getBoundingClientRect()
    const menuH = menuRef.current?.offsetHeight ?? 0
    const below = r.bottom + 4
    const top = menuH && below + menuH > window.innerHeight - 8 ? Math.max(8, r.top - menuH - 4) : below
    setPos(align === 'right' ? { top, right: window.innerWidth - r.right } : { top, left: r.left })
  }, [open, align])

  useEffect(() => {
    if (!open) return
    const close = () => setOpen(false)
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node
      if (!ref.current?.contains(t) && !menuRef.current?.contains(t)) close()
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); close() } }
    const onScroll = (e: Event) => { if (!menuRef.current?.contains(e.target as Node)) close() }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey, true)
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', close)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey, true)
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', close)
    }
  }, [open])

  return (
    <div ref={ref} className={`relative ${className}`}>
      {trigger(() => setOpen((o) => !o))}
      {open && (
        <div
          ref={menuRef}
          role="menu"
          className="fixed z-50 min-w-48 rounded-xl border border-line2 bg-panel2 p-1 shadow-[0_12px_32px_-8px_rgb(0_0_0/0.6)]"
          style={pos ?? { visibility: 'hidden', top: 0, left: 0 }}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  )
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const titleId = useId()
  const boxRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    boxRef.current?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); closeRef.current() } }
    document.addEventListener('keydown', onKey, true)
    return () => { document.removeEventListener('keydown', onKey, true); prev?.focus?.() }
  }, [])
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/65 p-6" onMouseDown={onClose}>
      <div
        ref={boxRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`panel max-h-full w-full overflow-auto p-6 outline-none ${wide ? 'max-w-3xl' : 'max-w-md'}`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 id={titleId} className="text-lg font-semibold">{title}</h2>
          <button className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Fechar" title="Fechar (Esc)"><X size={16} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function fmtTime(sec: number) {
  const s = Math.max(0, Math.floor(sec))
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
}

export function useNow(intervalMs: number, active = true) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    if (!active) return
    const t = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(t)
  }, [intervalMs, active])
  return now
}
