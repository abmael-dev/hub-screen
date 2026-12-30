import { useState } from 'react'
import {
  ArrowRight, ArrowUpRight, Briefcase, CalendarRange, Check, Clock, FilePlus2,
  FolderOpen, GraduationCap, Heart, SlidersHorizontal, Trash2, User
} from 'lucide-react'
import { LIMITS } from '@/shared/engine'
import type { OperatorProfile } from './Setup'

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

function findTemplate(tpl: string) {
  const norm = tpl.toLowerCase()
  return TEMPLATES.find((t) => t.id === norm || t.label.toLowerCase() === norm) ?? TEMPLATES[4]
}

interface Props {
  operator: OperatorProfile
  projects: ProjectEntry[]
  activeProjectId?: string | null
  canReturn?: boolean
  onCreate: (name: string, template: string, baseProjects?: ProjectEntry[]) => void
  onOpen: (project: ProjectEntry) => void
  onSaveList: (next: ProjectEntry[]) => void
  onCancel?: () => void
  onEditOperator: () => void
}

export function Projects({ operator, projects, activeProjectId, canReturn, onCreate, onOpen, onSaveList, onCancel, onEditOperator }: Props) {
  const [name, setName] = useState('')
  const [template, setTemplate] = useState<string>('formatura')
  const [draftProjects, setDraftProjects] = useState<ProjectEntry[]>(projects)

  const listDirty = JSON.stringify(draftProjects) !== JSON.stringify(projects)
  const activeStillExists = !!activeProjectId && draftProjects.some((p) => p.id === activeProjectId)
  const nearLimit = name.length >= LIMITS.projectName - 6

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    const tpl = TEMPLATES.find((t) => t.id === template)
    const finalName = (name.trim() || `Novo projeto (${tpl?.label ?? 'Evento'})`).slice(0, LIMITS.projectName)
    onCreate(finalName, tpl?.label ?? 'Evento', draftProjects)
  }

  const handleSaveAndReturn = () => {
    if (name.trim()) {
      const tpl = TEMPLATES.find((t) => t.id === template)
      onCreate(name.trim().slice(0, LIMITS.projectName), tpl?.label ?? 'Evento', draftProjects)
      return
    }
    if (listDirty) onSaveList(draftProjects)
    if (activeStillExists) onCancel?.()
  }

  return (
    <div className="grid h-full w-full place-items-center overflow-auto bg-bg p-6">
      <div className="w-full max-w-5xl space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-4 px-1">
          <div className="flex items-center gap-3">
            <img src="./favicon.png" alt="" className="h-9 w-9 object-contain" />
            <div>
              <span className="text-lg font-bold tracking-tight">Hub Screen</span>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted">
                <span className="inline-flex items-center gap-1">
                  <User size={12} strokeWidth={1.75} className="text-subtle" aria-hidden /> {operator.name}
                </span>
                <span className="text-line2" aria-hidden>·</span>
                <span className="inline-flex max-w-md items-center gap-1 truncate" title={operator.projectsDir}>
                  <FolderOpen size={12} strokeWidth={1.75} className="shrink-0 text-subtle" aria-hidden />
                  <span className="truncate font-mono text-[11px]">{operator.projectsDir}</span>
                </span>
              </div>
            </div>
          </div>
          <button className="btn btn-ghost" onClick={onEditOperator}>
            <SlidersHorizontal size={14} strokeWidth={1.75} /> Alterar usuário / pasta
          </button>
        </header>

        <div className="grid gap-5 md:grid-cols-[1.1fr_1.05fr]">
          {/* Novo projeto */}
          <section className="panel p-6" aria-label="Novo projeto">
            <h1 className="text-lg font-semibold">Novo projeto</h1>
            <p className="mt-1 text-xs text-muted">Dê um nome para sua apresentação e escolha um ponto de partida</p>

            <form onSubmit={handleCreate} className="mt-5 space-y-4">
              <label className="block">
                <div className="mb-1 flex items-center justify-between px-0.5">
                  <span className="text-xs text-muted">Nome do projeto</span>
                  <span className={`text-[11px] tabular-nums ${nearLimit ? 'text-accent2' : 'text-subtle'}`}>
                    {name.length}/{LIMITS.projectName}
                  </span>
                </div>
                <input
                  className="input"
                  maxLength={LIMITS.projectName}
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
                          active ? 'border-accent/50 bg-panel3 text-white' : 'border-line bg-panel2 text-fg hover:border-line2 hover:bg-panel3/70'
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
                Criar projeto e abrir <ArrowRight size={15} strokeWidth={1.75} />
              </button>
            </form>
          </section>

          {/* Últimas apresentações */}
          <section className="panel flex flex-col p-6" aria-label="Últimas apresentações">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold">Últimas apresentações</h2>
                <p className="mt-0.5 text-xs text-muted">Salvas localmente neste computador</p>
              </div>
              <span className="rounded-md bg-panel2 px-2.5 py-1 text-xs font-medium tabular-nums text-muted">
                {draftProjects.length} {draftProjects.length === 1 ? 'projeto' : 'projetos'}
              </span>
            </div>

            <div className="-mr-1 min-h-0 flex-1 space-y-2.5 overflow-auto pr-1">
              {draftProjects.map((p) => {
                const tpl = findTemplate(p.template)
                const TplIcon = tpl.icon
                return (
                  <div
                    key={p.id}
                    tabIndex={0}
                    role="button"
                    onClick={() => { if (listDirty) onSaveList(draftProjects); onOpen(p) }}
                    onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) { e.preventDefault(); if (listDirty) onSaveList(draftProjects); onOpen(p) } }}
                    className="group relative flex cursor-pointer items-center gap-3.5 rounded-xl border border-line/80 bg-panel2 px-4 py-3 outline-none transition-[border-color,background-color] hover:border-line2 hover:bg-panel3/80 focus-visible:border-accent2"
                  >
                    <TplIcon size={18} strokeWidth={1.75} className="shrink-0 text-muted transition-colors group-hover:text-white" aria-hidden />

                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-white">{p.name}</div>
                      <div className="mt-1 flex items-center text-xs text-muted">
                        <span className="inline-flex items-center gap-1">
                          <Clock size={11} strokeWidth={1.75} className="text-subtle" aria-hidden /> {p.updatedAt}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <span
                        className="reveal inline-flex items-center gap-1 rounded-lg bg-accent px-2.5 py-1.5 text-xs font-semibold text-white"
                        aria-hidden
                      >
                        Abrir <ArrowUpRight size={13} strokeWidth={2} />
                      </span>
                      <button
                        type="button"
                        className="btn btn-ghost btn-icon reveal hover:!bg-danger/15 hover:!text-danger"
                        title="Remover da lista"
                        aria-label={`Remover projeto ${p.name}`}
                        onClick={(e) => { e.stopPropagation(); setDraftProjects((prev) => prev.filter((x) => x.id !== p.id)) }}
                      >
                        <Trash2 size={14} strokeWidth={1.75} />
                      </button>
                    </div>
                  </div>
                )
              })}
              {draftProjects.length === 0 && (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line2 px-4 py-12 text-center">
                  <FolderOpen size={22} strokeWidth={1.5} className="mb-2 text-subtle" aria-hidden />
                  <p className="text-sm font-medium text-muted">Nenhum projeto salvo ainda</p>
                  <p className="mt-1 text-xs text-subtle">Crie sua primeira apresentação ao lado para começar.</p>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Rodapé padrão quando há um projeto aberto ao qual voltar */}
        {canReturn && onCancel && (
          <footer className="flex items-center justify-between gap-3 border-t border-line pt-4 px-1">
            <span className="text-xs text-muted">
              {!activeStillExists && !name.trim()
                ? 'O projeto atual foi removido da lista'
                : listDirty || name.trim()
                  ? 'Há alterações não salvas'
                  : 'Você pode voltar ao projeto atual a qualquer momento'}
            </span>
            <div className="flex items-center gap-2">
              <button type="button" className="btn" onClick={onCancel}>Cancelar</button>
              <button type="button" className="btn btn-primary" onClick={handleSaveAndReturn}>
                <Check size={14} strokeWidth={2} /> {!activeStillExists && !name.trim() ? 'Salvar alterações' : 'Salvar e voltar'}
              </button>
            </div>
          </footer>
        )}
      </div>
    </div>
  )
}
