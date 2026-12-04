import { useState } from 'react'
import { ArrowRight, Briefcase, CalendarRange, Clock, FilePlus2, FolderKanban, GraduationCap, Heart, LogOut, Trash2 } from 'lucide-react'
import type { UserSession } from './Login'

export interface ProjectEntry {
  id: string
  name: string
  template: string
  updatedAt: string
}

const TEMPLATES = [
  { id: 'formatura', label: 'Formatura', desc: 'Abertura, vídeos, juramento e homenagens', icon: GraduationCap },
  { id: 'corporativo', label: 'Corporativo', desc: 'Palestras, painéis e avisos', icon: Briefcase },
  { id: 'evento', label: 'Evento / Culto', desc: 'Slides, letras, vídeos e roteiro', icon: CalendarRange },
  { id: 'casamento', label: 'Casamento', desc: 'Fotos, retrospectiva e fundo de espera', icon: Heart },
  { id: 'branco', label: 'Em branco', desc: 'Começar do zero', icon: FilePlus2 }
] as const

interface Props {
  user: UserSession
  projects: ProjectEntry[]
  onCreate: (name: string, template: string) => void
  onOpen: (project: ProjectEntry) => void
  onDelete: (id: string) => void
  onLogout: () => void
}

export function Projects({ user, projects, onCreate, onOpen, onDelete, onLogout }: Props) {
  const [name, setName] = useState('')
  const [template, setTemplate] = useState<string>('formatura')

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    const finalName = name.trim() || `Novo projeto (${TEMPLATES.find((t) => t.id === template)?.label ?? 'Evento'})`
    onCreate(finalName, template)
  }

  return (
    <div className="grid h-full w-full place-items-center overflow-auto bg-bg p-6">
      <div className="w-full max-w-5xl space-y-5">
        <header className="flex items-center justify-between gap-4 px-1">
          <div className="flex items-center gap-3">
            <img src="./logo.png" alt="" className="h-9 w-9 rounded-lg object-cover ring-1 ring-white/10" />
            <div>
              <span className="text-lg font-bold tracking-tight">Hub Screen</span>
              <p className="text-xs text-muted">Olá, {user.name} · {user.email}</p>
            </div>
          </div>
          <button className="btn btn-ghost" onClick={onLogout}><LogOut size={14} /> Sair</button>
        </header>

        <div className="grid gap-5 md:grid-cols-[1.2fr_1fr]">
          {/* Novo projeto */}
          <section className="panel p-6" aria-label="Novo projeto">
            <h1 className="text-lg font-semibold">Novo projeto</h1>
            <p className="mt-1 text-xs text-muted">Dê um nome para sua apresentação e escolha um ponto de partida</p>

            <form onSubmit={handleCreate} className="mt-5 space-y-4">
              <label className="block">
                <span className="label">Nome do projeto</span>
                <input
                  className="input"
                  maxLength={120}
                  placeholder="Ex.: Formatura de Engenharia 2026"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoFocus
                />
              </label>

              <div>
                <span className="label" id="template-label">Modelo de evento</span>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3" role="group" aria-labelledby="template-label">
                  {TEMPLATES.map((t) => {
                    const Icon = t.icon
                    const active = template === t.id
                    return (
                      <button
                        type="button"
                        key={t.id}
                        aria-pressed={active}
                        onClick={() => setTemplate(t.id)}
                        className={`cursor-pointer rounded-xl border p-3 text-left transition-colors ${
                          active ? 'border-accent bg-accent/15 text-white' : 'border-line bg-panel2 text-fg hover:border-line2 hover:bg-panel3'
                        }`}
                      >
                        <Icon size={17} strokeWidth={1.75} className={active ? 'text-accent2' : 'text-muted'} aria-hidden />
                        <div className="mt-2 text-xs font-semibold">{t.label}</div>
                        <div className="mt-0.5 text-[11px] leading-snug text-muted">{t.desc}</div>
                      </button>
                    )
                  })}
                </div>
              </div>

              <button type="submit" className="btn btn-primary w-full !py-2.5 text-sm">
                Criar projeto e abrir <ArrowRight size={15} />
              </button>
            </form>
          </section>

          {/* Últimas apresentações */}
          <section className="panel flex flex-col p-6" aria-label="Últimas apresentações">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Últimas apresentações</h2>
              <span className="rounded-md bg-panel2 px-2 py-0.5 text-xs tabular-nums text-muted">{projects.length}</span>
            </div>

            <div className="min-h-0 flex-1 space-y-2 overflow-auto pr-1">
              {projects.map((p) => (
                <div
                  key={p.id}
                  tabIndex={0}
                  role="button"
                  onClick={() => onOpen(p)}
                  onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) { e.preventDefault(); onOpen(p) } }}
                  className="group flex cursor-pointer items-center gap-3 rounded-xl border border-transparent bg-panel2 p-3 outline-none transition-colors hover:border-accent/60 hover:bg-panel3 focus-visible:border-accent2"
                >
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-accent/15 text-accent2">
                    <FolderKanban size={16} strokeWidth={1.75} aria-hidden />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold">{p.name}</div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
                      <Clock size={11} aria-hidden /> {p.updatedAt} · {p.template}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon reveal hover:!text-danger"
                    title="Excluir projeto"
                    aria-label={`Excluir projeto ${p.name}`}
                    onClick={(e) => { e.stopPropagation(); onDelete(p.id) }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
              {projects.length === 0 && (
                <div className="px-4 py-12 text-center">
                  <p className="text-sm text-muted">Nenhum projeto recente ainda.</p>
                  <p className="mt-1 text-xs text-subtle">Crie um novo projeto ao lado para começar.</p>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
