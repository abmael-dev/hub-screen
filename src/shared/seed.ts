import type { IdleBackground, MediaItem, RundownItem, ScreenConfig, ScreenGroup } from './types'

export const BACKGROUND_PRESETS: { name: string; bg: IdleBackground }[] = [
  { name: 'Logo Hub Screen', bg: { type: 'logo', value: '#000000' } },
  { name: 'Preto', bg: { type: 'color', value: '#000000' } },
  { name: 'Grafite', bg: { type: 'color', value: '#111318' } },
  { name: 'Branco', bg: { type: 'color', value: '#f4f5f8' } }
]

const g = (a: string, b: string, deg = 135) => `linear-gradient(${deg}deg,${a},${b})`

export const SEED_SCREENS: ScreenConfig[] = [
  { id: 'tela-1', name: 'Tela principal', description: 'Monitor do computador', width: 1920, height: 1080, role: 'projection', enabled: true, background: BACKGROUND_PRESETS[0].bg },
  { id: 'tela-2', name: 'Tela 1', description: 'Data show esquerdo', width: 1920, height: 1080, role: 'projection', enabled: true, background: BACKGROUND_PRESETS[0].bg },
  { id: 'tela-3', name: 'Tela 2', description: 'Data show direito', width: 1280, height: 720, role: 'projection', enabled: true, background: BACKGROUND_PRESETS[1].bg }
]

export const SEED_GROUPS: ScreenGroup[] = [
  { id: 'g-datashows', name: 'Data shows', screenIds: ['tela-1', 'tela-2'] }
]

export const SEED_LIBRARY: MediaItem[] = [
  {
    id: 's-boasvindas', kind: 'slide', title: 'Boas-vindas ao Evento', gradient: g('#4c2fd1', '#2a1a7a'),
    src: './media/cena-palco.jpg',
    pages: [
      { title: 'Sejam Bem-Vindos', subtitle: 'Auditório Principal · O evento começará em instantes' },
      { title: 'Formatura de Engenharia 2026', subtitle: 'Turma Eng. Civil · Famílias, amigos e convidados' }
    ]
  },
  {
    id: 's-avisos', kind: 'slide', title: 'Avisos Gerais do Evento', gradient: g('#0a1228', '#38bdf8'),
    src: './media/cena-estudio.svg',
    pages: [
      { title: 'Celular no Silencioso', subtitle: 'Por favor, mantenha seu aparelho no modo silencioso durante a programação' },
      { title: 'Intervalo e Recepção', subtitle: 'Coffee break disponível no saguão principal' },
      { title: 'Fotos e Redes Sociais', subtitle: 'Registre os melhores momentos e compartilhe com a equipe' }
    ]
  },
  {
    id: 's-palestra', kind: 'slide', title: 'Palestra / Conferência', gradient: g('#0c1229', '#582b5c'),
    src: './media/cena-skyline.svg',
    pages: [
      { title: 'Abertura da Palestra', subtitle: 'Tema principal · Apresentação e contexto' },
      { title: 'Pontos-Chave', subtitle: 'Resumo visual dos tópicos abordados' },
      { title: 'Perguntas e Respostas', subtitle: 'Espaço aberto para dúvidas da plateia (Q&A)' }
    ]
  },
  {
    id: 's-trajetoria', kind: 'slide', title: 'Trajetória / Retrospectiva', gradient: g('#0d3fbf', '#0a2a38'),
    src: './media/paisagem-montanhas.jpg',
    pages: [{ title: '2021', subtitle: 'O início da jornada' }, { title: '2023', subtitle: 'Estágios e projetos' }, { title: '2026', subtitle: 'A conquista' }]
  },
  {
    id: 's-agradecimentos', kind: 'slide', title: 'Encerramento e Agradecimentos', gradient: g('#b4659a', '#6d5bd0'),
    src: './media/paisagem-costa.jpg',
    pages: [{ title: 'Obrigado pela Presença!', subtitle: 'Aos professores, famílias, equipe técnica e convidados' }]
  },
  { id: 'v-contagem', kind: 'video', title: 'Contagem Regressiva (10s → 0).mp4', gradient: g('#d9540b', '#f0a30b'), src: './media/video-contagem.mp4', durationSec: 12 },
  { id: 'v-bemvindo', kind: 'video', title: 'Abertura – Sejam Bem-Vindos (loop).mp4', gradient: g('#4c2fd1', '#9333ea'), src: './media/video-bem-vindo-loop.mp4', durationSec: 8, loop: true },
  { id: 'v-intervalo', kind: 'video', title: 'Intervalo – Voltamos em Breve (loop).mp4', gradient: g('#0f3460', '#1f7a4d'), src: './media/video-intervalo-loop.mp4', durationSec: 8, loop: true },
  { id: 'v-ensaio', kind: 'video', title: 'Palco – Luzes Cênicas (loop).mp4', gradient: g('#a53be8', '#f0457a'), src: './media/video-palco-loop.mp4', durationSec: 8, loop: true },
  { id: 'v-memorias', kind: 'video', title: 'Memórias da Turma.mp4', gradient: g('#0d6fbf', '#16b8d4'), src: './media/video-memorias.mp4', durationSec: 12 },
  { id: 'v-campus', kind: 'video', title: 'Fundo – Floresta (loop).mp4', gradient: g('#1fa04a', '#8bd13f'), src: './media/video-floresta-loop.mp4', durationSec: 8, loop: true },
  { id: 'v-depoimento', kind: 'video', title: 'Horizonte – Costa ao Entardecer.mp4', gradient: g('#4b5d78', '#7b8aa3'), src: './media/video-costa.mp4', durationSec: 8, loop: true },
  { id: 'v-homenagem', kind: 'video', title: 'Homenagem – Montanhas.mp4', gradient: g('#0d6fbf', '#6d3be8'), src: './media/video-montanhas.mp4', durationSec: 8, loop: true },
  { id: 'i-silencio', kind: 'image', title: 'Aviso – Modo Silencioso', gradient: g('#1e1b4b', '#6366f1', 150), src: './media/util-silencio.svg' },
  { id: 'i-wifi', kind: 'image', title: 'Aviso – Wi-Fi do Evento', gradient: g('#0f2942', '#38bdf8', 150), src: './media/util-wifi.svg' },
  { id: 'i-calibracao', kind: 'image', title: 'Calibração de Projetor 16:9', gradient: g('#12141a', '#22c55e', 150), src: './media/util-calibracao.svg' },
  { id: 'i-formatura', kind: 'image', title: 'Auditório de Formatura', gradient: g('#131b36', '#4664ff', 160), src: './media/cena-formatura.jpg' },
  { id: 'i-palco', kind: 'image', title: 'Palco Cênico', gradient: g('#2b0f5a', '#c13cff', 160), src: './media/cena-palco.jpg' },
  { id: 'i-estudio', kind: 'image', title: 'Estúdio Broadcast', gradient: g('#0a1228', '#38bdf8', 145), src: './media/cena-estudio.svg' },
  { id: 'i-skyline', kind: 'image', title: 'Skyline Noturno', gradient: g('#0c1229', '#582b5c', 160), src: './media/cena-skyline.svg' },
  { id: 'i-logo', kind: 'image', title: 'Brasão da Turma', gradient: g('#102a5c', '#1d6fd1'), src: './media/cena-brasao.svg' },
  { id: 'i-montanha', kind: 'image', title: 'Montanhas ao Amanhecer', gradient: g('#27405c', '#d8a15b', 170), src: './media/paisagem-montanhas.jpg' },
  { id: 'i-costa', kind: 'image', title: 'Falésias e Oceano', gradient: g('#0f3460', '#e97752', 160), src: './media/paisagem-costa.jpg' },
  { id: 'i-floresta', kind: 'image', title: 'Floresta com Neblina', gradient: g('#143a2b', '#4d7c4f', 150), src: './media/paisagem-floresta.jpg' },
  {
    id: 't-juramento', kind: 'text', title: 'Juramento', gradient: g('#222a4a', '#3b2f7a'),
    texts: [
      'Prometo exercer a engenharia com ética, responsabilidade e compromisso com a sociedade.',
      'Prometo zelar pela vida, pelo meio ambiente e pelo bem comum em cada projeto.',
      'Prometo buscar conhecimento continuamente e honrar os mestres que me formaram.'
    ]
  },
  {
    id: 't-discurso', kind: 'text', title: 'Discurso do orador', gradient: g('#222a4a', '#5b3b7a'),
    texts: ['Hoje celebramos o fim de uma etapa e o começo de muitas outras.', 'Cada desafio superado nos trouxe até aqui. Obrigado, turma!']
  },
  {
    id: 't-aviso', kind: 'text', title: 'Aviso – Fotos no saguão', gradient: g('#3a2a1a', '#c76a1a'),
    texts: ['Sessão de fotos no saguão logo após a cerimônia.']
  }
]

export const SEED_RUNDOWN: RundownItem[] = []

export const BUILTIN_MEDIA_IDS = new Set(SEED_LIBRARY.map((m) => m.id))

/** Garante que mídias importadas/criadas pelo usuário fiquem sempre no topo, antes da biblioteca padrão. */
export function sortLibraryUserFirst(items: MediaItem[]): MediaItem[] {
  const userItems: MediaItem[] = []
  const builtinItems: MediaItem[] = []
  for (const m of items) {
    if (BUILTIN_MEDIA_IDS.has(m.id)) builtinItems.push(m)
    else userItems.push(m)
  }
  return [...userItems, ...builtinItems]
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

/** Atualiza itens de demonstração antigos (sem arquivo) com as mídias reais da biblioteca padrão. */
export function hydrateSeedLibrary(saved: MediaItem[]): MediaItem[] {
  const seedById = new Map(SEED_LIBRARY.map((m) => [m.id, m]))
  const existingIds = new Set(saved.map((m) => m.id))
  const updated = saved.map((item) => {
    const seed = seedById.get(item.id)
    if (!seed) return item
    if (seed.src && (!item.src || item.src === seed.src)) {
      return { ...item, title: seed.title, src: seed.src, durationSec: seed.durationSec, loop: seed.loop }
    }
    return item
  })
  const missingSeeds = SEED_LIBRARY.filter((m) => m.src && !existingIds.has(m.id))
  return sortLibraryUserFirst(missingSeeds.length ? [...updated, ...missingSeeds] : updated)
}
