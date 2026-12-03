import { useEffect, useRef, useState, type ReactNode } from 'react'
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
      className={`rounded-md border border-line bg-bg px-2 py-1 text-xs text-white outline-none focus:border-accent ${className}`}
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

export function Popover({ trigger, children, align = 'right' }: { trigger: (toggle: () => void) => ReactNode; children: (close: () => void) => ReactNode; align?: 'left' | 'right' }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const h = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [open])
  return (
    <div ref={ref} className="relative">
      {trigger(() => setOpen((o) => !o))}
      {open && (
        <div className={`absolute z-40 mt-1 min-w-48 rounded-xl border border-line bg-panel2 p-1 shadow-2xl ${align === 'right' ? 'right-0' : 'left-0'}`}>
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  )
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-6" onMouseDown={onClose}>
      <div className={`panel max-h-full w-full overflow-auto p-5 ${wide ? 'max-w-3xl' : 'max-w-md'}`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button className="btn" onClick={onClose}>Fechar</button>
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
