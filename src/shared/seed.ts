import type { IdleBackground, MediaItem, RundownItem, ScreenConfig, ScreenGroup } from './types'

export const BACKGROUND_PRESETS: { name: string; bg: IdleBackground }[] = [
  { name: 'Aurora', bg: { type: 'gradient', value: 'linear-gradient(135deg,#b4659a 0%,#6d5bd0 45%,#0d3fbf 75%,#0a2a38 100%)' } },
  { name: 'Pôr do sol', bg: { type: 'gradient', value: 'linear-gradient(160deg,#0a1f44 0%,#1d3f8f 45%,#ff7a59 100%)' } },
  { name: 'Floresta', bg: { type: 'gradient', value: 'linear-gradient(135deg,#0b3d2e 0%,#1f7a4d 55%,#8bd13f 100%)' } },
  { name: 'Noite', bg: { type: 'gradient', value: 'linear-gradient(160deg,#0b0b14 0%,#1a1740 100%)' } },
  { name: 'Preto', bg: { type: 'color', value: '#000000' } },
  { name: 'Branco', bg: { type: 'color', value: '#f4f5f8' } },
  { name: 'Logo Hub Screen', bg: { type: 'logo', value: 'linear-gradient(135deg,#b4659a 0%,#6d5bd0 40%,#0d3fbf 70%,#ff7a59 100%)' } }
]

const g = (a: string, b: string, deg = 135) => `linear-gradient(${deg}deg,${a},${b})`

export const SEED_SCREENS: ScreenConfig[] = [
  { id: 'tela-1', name: 'Tela 1', description: 'Data show esquerdo', width: 1920, height: 1080, role: 'projection', enabled: true, background: BACKGROUND_PRESETS[0].bg },
  { id: 'tela-2', name: 'Tela 2', description: 'Data show direito', width: 1920, height: 1080, role: 'projection', enabled: true, background: BACKGROUND_PRESETS[1].bg },
  { id: 'tela-3', name: 'Tela 3', description: 'Painel lateral', width: 1280, height: 720, role: 'projection', enabled: true, background: BACKGROUND_PRESETS[6].bg }
]

export const SEED_GROUPS: ScreenGroup[] = [
  { id: 'g-datashows', name: 'Data shows', screenIds: ['tela-1', 'tela-2'] }
]

export const SEED_LIBRARY: MediaItem[] = [
  {
    id: 's-boasvindas', kind: 'slide', title: 'Boas-vindas', gradient: g('#4c2fd1', '#2a1a7a'),
    pages: [{ title: 'Formatura de Engenharia 2026', subtitle: 'Turma Eng. Civil · Auditório · 19h00' }, { title: 'Sejam bem-vindos', subtitle: 'Famílias, amigos e convidados' }]
  },
  {
    id: 's-trajetoria', kind: 'slide', title: 'Trajetória da turma', gradient: g('#0d3fbf', '#0a2a38'),
    pages: [{ title: '2021', subtitle: 'O início da jornada' }, { title: '2023', subtitle: 'Estágios e projetos' }, { title: '2026', subtitle: 'A conquista' }]
  },
  {
    id: 's-agradecimentos', kind: 'slide', title: 'Agradecimentos', gradient: g('#b4659a', '#6d5bd0'),
    pages: [{ title: 'Obrigado', subtitle: 'Aos professores, famílias e amigos' }]
  },
  { id: 'v-memorias', kind: 'video', title: 'Memórias da Turma.mp4', gradient: g('#0d6fbf', '#16b8d4'), durationSec: 165 },
  { id: 'v-ensaio', kind: 'video', title: 'Aviso – Ensaio Geral.mp4', gradient: g('#a53be8', '#f0457a'), durationSec: 79 },
  { id: 'v-campus', kind: 'video', title: 'Fundo – Campus (loop).mp4', gradient: g('#1fa04a', '#8bd13f'), durationSec: 500, loop: true },
  { id: 'v-contagem', kind: 'video', title: 'Contagem Regressiva 5 min.mp4', gradient: g('#d9540b', '#f0a30b'), durationSec: 300 },
  { id: 'v-depoimento', kind: 'video', title: 'Depoimento – Formandos.mp4', gradient: g('#4b5d78', '#7b8aa3'), durationSec: 396 },
  { id: 'v-homenagem', kind: 'video', title: 'Homenagem aos Professores.mp4', gradient: g('#0d6fbf', '#6d3be8'), durationSec: 170 },
  { id: 'i-palco', kind: 'image', title: 'Palco roxo', gradient: g('#2b0f5a', '#c13cff', 160) },
  { id: 'i-montanha', kind: 'image', title: 'Montanhas', gradient: g('#27405c', '#d8a15b', 170) },
  { id: 'i-logo', kind: 'image', title: 'Brasão da turma', gradient: g('#102a5c', '#1d6fd1') },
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

export const SEED_RUNDOWN: RundownItem[] = [
  { id: 'r1', label: 'Abertura', subtitle: 'Slide de boas-vindas', mediaId: 's-boasvindas', target: { type: 'all' } },
  { id: 'r2', label: 'Trajetória da turma', subtitle: 'Slides', mediaId: 's-trajetoria', target: { type: 'screen', screenId: 'tela-2' } },
  { id: 'r3', label: 'Vídeo de memórias', subtitle: 'Vídeo', mediaId: 'v-memorias', target: { type: 'screen', screenId: 'tela-1' } },
  { id: 'r4', label: 'Homenagem aos professores', subtitle: 'Vídeo', mediaId: 'v-homenagem', target: { type: 'all' } },
  { id: 'r5', label: 'Juramento', subtitle: 'Texto', mediaId: 't-juramento', target: { type: 'group', groupId: 'g-datashows' } },
  { id: 'r6', label: 'Discurso do orador', subtitle: 'Texto', mediaId: 't-discurso', target: { type: 'screen', screenId: 'tela-2' } },
  { id: 'r7', label: 'Finalização', subtitle: 'Slide', mediaId: 's-agradecimentos', target: { type: 'all' } }
]
