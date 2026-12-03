import { useState } from 'react'
import { ArrowRight, Lock, Mail, User } from 'lucide-react'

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
      <div className="panel w-full max-w-md p-7">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold tracking-tight">Hub Screen</h1>
          <p className="mt-1 text-xs text-white/50">
            {mode === 'login' ? 'Entre para gerenciar suas apresentações e telas' : 'Crie sua conta para começar'}
          </p>
        </div>

        <form onSubmit={submit} className="space-y-3.5">
          {mode === 'register' && (
            <label className="block">
              <span className="mb-1 block text-xs text-white/60">Nome</span>
              <div className="relative">
                <User size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
                <input
                  className="input pl-10"
                  type="text"
                  placeholder="Seu nome"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoFocus
                />
              </div>
            </label>
          )}

          <label className="block">
            <span className="mb-1 block text-xs text-white/60">E-mail</span>
            <div className="relative">
              <Mail size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
              <input
                className="input pl-10"
                type="email"
                placeholder="voce@exemplo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoFocus={mode === 'login'}
              />
            </div>
          </label>

          <label className="block">
            <span className="mb-1 block text-xs text-white/60">Senha</span>
            <div className="relative">
              <Lock size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
              <input
                className="input pl-10"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </label>

          {error && <p className="text-xs text-danger">{error}</p>}

          <button type="submit" className="btn btn-primary mt-2 w-full !py-2.5 text-sm">
            {mode === 'login' ? 'Entrar' : 'Criar conta'} <ArrowRight size={15} />
          </button>
        </form>

        <div className="mt-5 flex items-center justify-between border-t border-line pt-4 text-xs text-white/50">
          <button
            type="button"
            className="cursor-pointer hover:text-white"
            onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError('') }}
          >
            {mode === 'login' ? 'Não tem conta? Criar agora' : 'Já tenho conta · Entrar'}
          </button>
          <button
            type="button"
            className="cursor-pointer text-accent2 hover:underline"
            onClick={() => onLogin({ name: 'Operador', email: 'operador@local' })}
          >
            Entrar sem conta
          </button>
        </div>
      </div>
    </div>
  )
}
