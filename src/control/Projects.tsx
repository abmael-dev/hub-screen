import { useState } from 'react'
import { ArrowRight, Briefcase, Clock, FilePlus2, FolderOpen, GraduationCap, Heart, LogOut, Sparkles, Trash2 } from 'lucide-react'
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
  { id: 'evento', label: 'Evento / Culto', desc: 'Slides, letras, vídeos e roteiro', icon: Sparkles },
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
        <header className="flex items-center justify-between px-1">
          <div>
            <span className="text-xl font-bold tracking-tight">Hub Screen</span>
            <p className="text-xs text-white/45">Olá, {user.name} ({user.email})</p>
          </div>
          <button className="btn" onClick={onLogout}><LogOut size={14} /> Sair</button>
        </header>

        <div className="grid gap-5 md:grid-cols-[1.2fr_1fr]">
          {/* Novo projeto */}
          <section className="panel p-6">
            <h2 className="text-lg font-semibold">Novo projeto</h2>
            <p className="mt-0.5 text-xs text-white/45">Dê um nome para sua apresentação e escolha um ponto de partida</p>

            <form onSubmit={handleCreate} className="mt-5 space-y-4">
              <label className="block">
                <span className="mb-1 block text-xs text-white/60">Nome do projeto</span>
                <input
                  className="input"
                  placeholder="Ex.: Formatura de Engenharia 2026"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoFocus
                />
              </label>

              <div>
                <span className="mb-2 block text-xs text-white/60">Modelo de evento</span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {TEMPLATES.map((t) => {
                    const Icon = t.icon
                    const active = template === t.id
                    return (
                      <button
                        type="button"
                        key={t.id}
                        onClick={() => setTemplate(t.id)}
                        className={`cursor-pointer rounded-xl border p-3 text-left transition ${
                          active ? 'border-accent bg-accent/15 text-white' : 'border-line bg-panel2 text-white/70 hover:border-white/25'
                        }`}
                      >
                        <Icon size={16} className={active ? 'text-accent2' : 'text-white/50'} />
                        <div className="mt-2 text-xs font-semibold">{t.label}</div>
                        <div className="mt-0.5 text-[11px] leading-snug text-white/45">{t.desc}</div>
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
          <section className="panel flex flex-col p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Últimas apresentações</h2>
              <span className="text-xs text-white/40">{projects.length}</span>
            </div>

            <div className="min-h-0 flex-1 space-y-2 overflow-auto pr-1">
              {projects.map((p) => (
                <div
                  key={p.id}
                  onClick={() => onOpen(p)}
                  className="group flex cursor-pointer items-center gap-3 rounded-xl border border-transparent bg-panel2 p-3 transition hover:border-accent/60"
                >
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-accent/15 text-accent2">
                    <FolderOpen size={16} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold">{p.name}</div>
                    <div className="flex items-center gap-1.5 text-xs text-white/40">
                      <Clock size={11} /> {p.updatedAt} · {p.template}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="opacity-0 transition group-hover:opacity-100"
                    title="Excluir projeto"
                    onClick={(e) => { e.stopPropagation(); onDelete(p.id) }}
                  >
                    <Trash2 size={14} className="text-white/40 hover:text-danger" />
                  </button>
                </div>
              ))}
              {projects.length === 0 && (
                <p className="py-12 text-center text-sm text-white/35">Nenhum projeto recente ainda.</p>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
