import { useEffect, useState } from 'react'
import { ArrowRight, FolderOpen, User } from 'lucide-react'

export interface OperatorProfile {
  name: string
  projectsDir: string
}

const DEFAULT_WEB_DIR = 'Documentos/Hub Screen/Projetos'

interface Props {
  initial?: OperatorProfile | null
  onSave: (profile: OperatorProfile) => void
  onCancel?: () => void
}

export function Setup({ initial, onSave, onCancel }: Props) {
  const [name, setName] = useState(initial?.name ?? '')
  const [projectsDir, setProjectsDir] = useState(initial?.projectsDir ?? '')
  const [error, setError] = useState('')
  const [picking, setPicking] = useState(false)

  useEffect(() => {
    if (initial?.projectsDir) return
    if (window.hub?.getDefaultProjectsDir) {
      void window.hub.getDefaultProjectsDir().then((dir) => {
        if (dir) setProjectsDir((cur) => cur || dir)
      })
    } else {
      setProjectsDir((cur) => cur || DEFAULT_WEB_DIR)
    }
  }, [initial?.projectsDir])

  const chooseFolder = async () => {
    setPicking(true)
    try {
      if (window.hub?.chooseProjectsDir) {
        const picked = await window.hub.chooseProjectsDir()
        if (picked) setProjectsDir(picked)
        return
      }
      // Fallback moderno no navegador (File System Access API, quando disponível)
      const w = window as unknown as { showDirectoryPicker?: () => Promise<{ name: string }> }
      if (typeof w.showDirectoryPicker === 'function') {
        const handle = await w.showDirectoryPicker()
        if (handle?.name) setProjectsDir(handle.name)
      }
    } catch {
      // usuário cancelou o seletor
    } finally {
      setPicking(false)
    }
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    const trimmedName = name.trim()
    const trimmedDir = projectsDir.trim()
    if (!trimmedName) {
      setError('Informe o nome de usuário.')
      return
    }
    if (!trimmedDir) {
      setError('Escolha ou informe a pasta onde salvar os projetos.')
      return
    }
    onSave({ name: trimmedName, projectsDir: trimmedDir })
  }

  return (
    <div className="grid h-full w-full place-items-center overflow-auto bg-bg p-6">
      <div className="panel w-full max-w-md p-8">
        <div className="mb-7 flex flex-col items-center text-center">
          <img src="./favicon.png" alt="" className="mb-3 h-12 w-12 rounded-xl object-cover ring-1 ring-white/10" />
          <h1 className="text-2xl font-bold tracking-tight">Hub Screen</h1>
          <p className="mt-1.5 text-sm text-muted">
            {initial ? 'Ajuste o nome de usuário e a pasta dos projetos' : 'Configure seu espaço para começar'}
          </p>
        </div>

        <form onSubmit={submit} className="space-y-4" noValidate>
          <label className="block">
            <span className="label">Nome de usuário</span>
            <div className="relative">
              <User size={15} strokeWidth={1.75} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle" aria-hidden />
              <input
                className="input pl-10"
                type="text"
                maxLength={80}
                placeholder="Ex.: João Silva"
                aria-invalid={error.includes('usuário') || undefined}
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
              />
            </div>
          </label>

          <div>
            <span className="label" id="projects-dir-label">Pasta para salvar os projetos</span>
            <div className="flex gap-2">
              <div className="relative min-w-0 flex-1">
                <FolderOpen size={15} strokeWidth={1.75} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle" aria-hidden />
                <input
                  className="input pl-10 font-mono text-xs"
                  type="text"
                  maxLength={260}
                  aria-labelledby="projects-dir-label"
                  aria-invalid={error.includes('pasta') || undefined}
                  placeholder="Documentos/Hub Screen/Projetos"
                  value={projectsDir}
                  onChange={(e) => setProjectsDir(e.target.value)}
                />
              </div>
              <button
                type="button"
                className="btn shrink-0"
                disabled={picking}
                onClick={() => void chooseFolder()}
              >
                <FolderOpen size={14} strokeWidth={1.75} /> Escolher…
              </button>
            </div>
            <p className="mt-1.5 text-xs text-subtle">
              Os arquivos de cada apresentação ficam gravados localmente nesta pasta.
            </p>
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-[#ff8a95]">
              {error}
            </p>
          )}

          <div className="flex gap-2 pt-2">
            {onCancel && (
              <button type="button" className="btn flex-1 !py-2.5 text-sm" onClick={onCancel}>
                Voltar
              </button>
            )}
            <button type="submit" className="btn btn-primary flex-1 !py-2.5 text-sm">
              {initial ? 'Salvar alterações' : 'Continuar'} <ArrowRight size={15} strokeWidth={1.75} />
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
