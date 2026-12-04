import { useState } from 'react'
import { ArrowRight, Eye, EyeOff, Lock, Mail, User } from 'lucide-react'

export interface UserSession {
  name: string
  email: string
}

interface Props {
  onLogin: (user: UserSession) => void
}

export function Login({ onLogin }: Props) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPwd, setShowPwd] = useState(false)
  const [error, setError] = useState('')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    const trimmedEmail = email.trim()
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Informe um e-mail válido.')
      return
    }
    if (password.length < 4) {
      setError('A senha deve ter pelo menos 4 caracteres.')
      return
    }
    if (mode === 'register' && !name.trim()) {
      setError('Informe seu nome.')
      return
    }
    const displayName = name.trim() || trimmedEmail.split('@')[0]
    onLogin({ name: displayName, email: trimmedEmail })
  }

  return (
    <div className="grid h-full w-full place-items-center overflow-auto bg-bg p-6">
      <div className="panel w-full max-w-md p-8">
        <div className="mb-7 flex flex-col items-center text-center">
          <img src="./logo.png" alt="" className="mb-3 h-12 w-12 rounded-xl object-cover ring-1 ring-white/10" />
          <h1 className="text-2xl font-bold tracking-tight">Hub Screen</h1>
          <p className="mt-1.5 text-sm text-muted">
            {mode === 'login' ? 'Entre para gerenciar suas apresentações e telas' : 'Crie sua conta para começar'}
          </p>
        </div>

        <form onSubmit={submit} className="space-y-4" noValidate>
          {mode === 'register' && (
            <label className="block">
              <span className="label">Nome</span>
              <div className="relative">
                <User size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle" aria-hidden />
                <input
                  className="input pl-10"
                  type="text"
                  maxLength={80}
                  autoComplete="name"
                  placeholder="Seu nome"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoFocus
                />
              </div>
            </label>
          )}

          <label className="block">
            <span className="label">E-mail</span>
            <div className="relative">
              <Mail size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle" aria-hidden />
              <input
                className="input pl-10"
                type="email"
                maxLength={120}
                autoComplete="email"
                aria-invalid={error.includes('e-mail') || undefined}
                placeholder="voce@exemplo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoFocus={mode === 'login'}
              />
            </div>
          </label>

          <label className="block">
            <span className="label">Senha</span>
            <div className="relative">
              <Lock size={15} strokeWidth={1.75} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-subtle" aria-hidden />
              <input
                className="input pl-10 pr-10"
                type={showPwd ? 'text' : 'password'}
                maxLength={128}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                aria-invalid={error.includes('senha') || undefined}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer rounded p-1 text-subtle transition-colors hover:text-white"
                aria-label={showPwd ? 'Ocultar senha' : 'Mostrar senha'}
                onClick={() => setShowPwd((v) => !v)}
              >
                {showPwd ? <EyeOff size={15} strokeWidth={1.75} /> : <Eye size={15} strokeWidth={1.75} />}
              </button>
            </div>
          </label>

          {error && (
            <p role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-[#ff8a95]">
              {error}
            </p>
          )}

          <button type="submit" className="btn btn-primary mt-2 w-full !py-2.5 text-sm">
            {mode === 'login' ? 'Entrar' : 'Criar conta'} <ArrowRight size={15} />
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between border-t border-line pt-4 text-xs text-muted">
          <button
            type="button"
            className="cursor-pointer rounded px-1 py-0.5 transition-colors hover:text-white"
            onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError('') }}
          >
            {mode === 'login' ? 'Não tem conta? Criar agora' : 'Já tenho conta · Entrar'}
          </button>
          <button
            type="button"
            className="cursor-pointer rounded px-1 py-0.5 font-medium text-accent2 underline-offset-4 hover:underline"
            onClick={() => onLogin({ name: 'Operador', email: 'operador@local' })}
          >
            Entrar sem conta
          </button>
        </div>
      </div>
    </div>
  )
}
