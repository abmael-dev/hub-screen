import type { IdleBackground, MediaItem, RundownItem, ScreenConfig, ScreenGroup } from './types'

export const BACKGROUND_PRESETS: { name: string; bg: IdleBackground }[] = [
  { name: 'Logo Hub Screen', bg: { type: 'logo', value: '#000000' } },
  { name: 'Preto', bg: { type: 'color', value: '#000000' } },
  { name: 'Grafite', bg: { type: 'color', value: '#111318' } },
  { name: 'Branco', bg: { type: 'color', value: '#f4f5f8' } }
]

export const SEED_SCREENS: ScreenConfig[] = [
  { id: 'tela-1', name: 'Tela principal', description: 'Monitor do computador', width: 1920, height: 1080, role: 'projection', enabled: true, background: BACKGROUND_PRESETS[0].bg },
  { id: 'tela-2', name: 'Tela 1', description: 'Data show esquerdo', width: 1920, height: 1080, role: 'projection', enabled: true, background: BACKGROUND_PRESETS[0].bg },
  { id: 'tela-3', name: 'Tela 2', description: 'Data show direito', width: 1280, height: 720, role: 'projection', enabled: true, background: BACKGROUND_PRESETS[1].bg }
]

export const SEED_GROUPS: ScreenGroup[] = [
  { id: 'g-datashows', name: 'Data shows', screenIds: ['tela-1', 'tela-2'] }
]

/** Biblioteca inicia limpa — o operador importa e cria apenas as mídias do próprio evento. */
export const SEED_LIBRARY: MediaItem[] = []

export const SEED_RUNDOWN: RundownItem[] = []

export const BUILTIN_MEDIA_IDS = new Set<string>()

/** IDs antigos de demonstração removidos automaticamente de projetos já salvos. */
const LEGACY_SEED_MEDIA_IDS = new Set([
  's-boasvindas', 's-avisos', 's-palestra', 's-trajetoria', 's-agradecimentos',
  'v-contagem', 'v-bemvindo', 'v-intervalo', 'v-ensaio', 'v-memorias', 'v-campus', 'v-depoimento', 'v-homenagem',
  'i-silencio', 'i-wifi', 'i-calibracao', 'i-formatura', 'i-palco', 'i-estudio', 'i-skyline', 'i-logo',
  'i-montanha', 'i-costa', 'i-floresta',
  't-juramento', 't-discurso', 't-aviso'
])

export function sortLibraryUserFirst(items: MediaItem[]): MediaItem[] {
  return items
}

/** Remove fundos de espera em gradiente antigos e atualiza a nomenclatura padrão (Tela principal, Tela 1, Tela 2…). */
export function hydrateScreens(saved: ScreenConfig[]): ScreenConfig[] {
  const isLegacyDefault =
    saved.length >= 3 &&
    saved[0].id === 'tela-1' && saved[0].name === 'Tela 1' && saved[0].description === 'Data show esquerdo' &&
    saved[1].id === 'tela-2' && saved[1].name === 'Tela 2' && saved[1].description === 'Data show direito' &&
    saved[2].id === 'tela-3' && saved[2].name === 'Tela 3' && saved[2].description === 'Painel lateral'

  return saved.map((s, idx) => {
    let next = s
    if (isLegacyDefault) {
      if (idx === 0) next = { ...next, name: 'Tela principal', description: 'Monitor do computador' }
      else if (idx === 1) next = { ...next, name: 'Tela 1', description: 'Data show esquerdo' }
      else if (idx === 2) next = { ...next, name: 'Tela 2', description: 'Data show direito' }
    }
    if (next.background.type === 'gradient') {
      return { ...next, background: BACKGROUND_PRESETS[0].bg }
    }
    if (next.background.type === 'logo' && next.background.value.includes('gradient')) {
      return { ...next, background: BACKGROUND_PRESETS[0].bg }
    }
    return next
  })
}

/** Remove mídias de demonstração antigas de projetos salvos, preservando tudo o que o usuário importou ou criou. */
export function hydrateSeedLibrary(saved: MediaItem[]): MediaItem[] {
  return saved.filter((item) => !LEGACY_SEED_MEDIA_IDS.has(item.id))
}
