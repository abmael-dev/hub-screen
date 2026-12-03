# Hub Slide — Arquitetura

> **Hub Slide** é um software de **apresentação ao vivo para múltiplas telas** — inspirado no Holyrics,
> mas **genérico para qualquer evento**: formaturas, cultos, conferências, eventos corporativos,
> casamentos, shows, palestras.
>
> O diferencial é o **gerenciamento de várias telas**: cada projetor/TV tem seu próprio conteúdo,
> seu próprio **fundo de espera**, e o operador escolhe **para qual tela (uma, várias ou todas)**
> cada slide, vídeo, imagem ou texto vai.
>
> **100% TypeScript** — processo principal, preload, UI de controle e janelas de saída.

---

## 1. Visão do produto

### 1.1 Princípios
1. **Agnóstico de evento.** Nada no núcleo é específico de culto. Letras de música, Bíblia, juramentos, listas de formandos etc. são apenas *conteúdos de texto* ou *pacotes opcionais*.
2. **Multi-tela de primeira classe.** Toda ação tem um **destino** (`Tela X`, `grupo de telas` ou `todas`).
3. **Nunca uma tela "vazia".** Quando nada está sendo exibido, a tela mostra seu **fundo de espera** (imagem, vídeo em loop, cor ou logo) — configurável por tela.
4. **Operação rápida ao vivo.** Atalhos, arrastar-e-soltar, pré-visualização antes de ir ao ar.

### 1.2 Funcionalidades

| Área | Funcionalidade | Inspiração Holyrics |
|---|---|---|
| **Telas** | Detectar projetores/TVs, nomear ("Data show esquerdo", "TV do palco"), definir resolução e papel | Telas de projeção |
| | **Grupos de telas** salvos ("Laterais", "Plateia", "Todas") | — (diferencial) |
| | **Fundo de espera por tela** (imagem, vídeo loop, cor sólida, logo) | Plano de fundo |
| | Tela preta / Limpar **por tela** e **geral** | Tela preta / Limpar |
| | **Modo duplicar**: espelhar o mesmo conteúdo em várias telas | — |
| | **Tela de retorno (palco)**: slide atual + próximo + cronômetro + notas | Tela de retorno |
| **Conteúdo** | Slides (PDF/imagens; PPTX via PDF) | Apresentações |
| | Vídeos (com loop, volume, início/fim) | Vídeos |
| | Imagens | Imagens |
| | Áudio (trilha de fundo independente das telas) | Áudios |
| | **Textos** com quebra automática em slides (letras, juramentos, homenagens, listas de nomes) | Músicas / Textos |
| | **Cronômetro / contagem regressiva** | Cronômetro |
| | **Avisos/letreiro** sobreposto (rodapé rolante, alerta) | Alertas |
| | Logo/marca d'água sobreposta | Logo |
| **Estilo** | **Temas**: fonte, cor, sombra, posição, fundo do texto — aplicáveis por item ou por tela | Temas |
| **Roteiro** | Playlist do evento com **destino por item** ("Tela 1", "Laterais", "Todas") | Lista de mídia |
| | Anterior / Próximo, ir ao ar, pré-visualização | — |
| **Projetos** | Projeto por evento ("Formatura Eng. 2026", "Conferência Tech") com autosave, recentes, exportar `.hubslide` | — |
| | **Modelos de evento** (Formatura, Culto, Corporativo, Casamento, Em branco) — só presets de roteiro/tema | — |
| **Extensões** *(opcional, fase 2)* | Pacote Bíblia, pacote de letras, controle remoto pelo celular (web), integração OBS/NDI | Bíblia, Remoto |

---

## 2. Conceito central: Telas × Camadas × Destino

### 2.1 Camadas de cada tela
Cada tela é composta por camadas empilhadas. O operador mexe em uma camada sem afetar as outras.

```mermaid
flowchart TB
    L5["5 · Tela preta (override total)"]
    L4["4 · Overlay: avisos, cronômetro, logo"]
    L3["3 · Texto: letras, títulos, nomes"]
    L2["2 · Mídia: slide, vídeo, imagem"]
    L1["1 · Fundo de espera (por tela)"]
    L5 --> L4 --> L3 --> L2 --> L1
```

| Ação | Efeito |
|---|---|
| Enviar vídeo/slide/imagem | Preenche camada **Mídia** |
| Enviar texto | Preenche camada **Texto** (sobre a mídia ou sobre o fundo do tema) |
| **Limpar** | Esvazia Mídia + Texto → aparece o **fundo de espera** |
| **Tela preta** | Ativa camada 5 (tudo preto, mantém estado por baixo) |
| Overlay | Liga/desliga independente (avisos continuam mesmo trocando slide) |

### 2.2 Destino (para onde vai)
Todo envio tem um `ScreenTarget`:

```ts
type ScreenTarget =
  | { type: 'screen'; screenId: string }  // uma tela
  | { type: 'group'; groupId: string }    // grupo salvo ("Laterais")
  | { type: 'screens'; screenIds: string[] } // seleção avulsa
  | { type: 'all' };                      // todas as telas de projeção
```

Ordem de resolução do destino ao enviar algo:
1. Destino escolhido explicitamente no botão **"Enviar para ▾"** / no cartão onde foi solto.
2. Destino definido no **item do roteiro**.
3. **Destino padrão** do tipo de mídia (ex.: vídeos → Todas; textos → Laterais) — configurável.
4. Tela atualmente **controlada** (selecionada no mapa de telas).

> Telas com papel **"retorno"** nunca recebem conteúdo de `all`; elas mostram a visão de palco.

---

## 3. Stack

| Camada | Tecnologia | Por quê |
|---|---|---|
| Runtime desktop | **Electron** | Várias janelas fullscreen, uma por display (`screen` API), arquivos locais |
| Build / dev | **electron-vite** + **Vite** | HMR, builds separados main/preload/renderer |
| UI | **React 19** + **TypeScript strict** | |
| Roteamento | **TanStack Router** | Rotas type-safe |
| Estilo | **Tailwind CSS v4** + **shadcn/ui** (Radix) + **lucide-react** | Tema escuro/claro, componentes acessíveis |
| Estado (UI) | **Zustand** | Espelho do estado vindo do main |
| Drag & drop | **dnd-kit** | Biblioteca → cartão de tela / roteiro; reordenar |
| Animações | **Motion** (Framer Motion) | Transições fade/slide nas saídas |
| Contratos | **Zod** | Schemas compartilhados IPC + persistência |
| Banco local | **SQLite** (`better-sqlite3`) + **Drizzle ORM** | |
| Mídia | `ffmpeg-static` / `ffprobe-static` | Duração, resolução, thumbnails |
| Slides | **pdfjs-dist** | PDF → imagens |
| Atalhos | `tinykeys` (renderer) + `globalShortcut` (main) | |
| Remoto *(fase 2)* | **Fastify** + **WebSocket** embutido no main | Controle pelo celular na rede local |
| Testes | **Vitest** + **Playwright** (`_electron`) | |
| Qualidade | ESLint (typescript-eslint), Prettier, Husky + lint-staged | |
| Distribuição | **electron-builder** + **electron-updater** | |
| Pacotes | **pnpm** | |

---

## 4. Modelo de processos

```mermaid
flowchart LR
    subgraph Main["Main process (Node + TS)"]
        DM["DisplayManager"]
        OWM["OutputWindowManager"]
        SE["ShowEngine (fonte da verdade)"]
        RR["TargetResolver"]
        BG["BackgroundService"]
        OV["OverlayService (avisos, timer, logo)"]
        CLK["PlaybackClock"]
        PS["ProjectService (Drizzle)"]
        MS["MediaService"]
        PROTO["hub-media://"]
    end

    subgraph Control["Renderer: Controle"]
        UI["Biblioteca · Mapa de telas · Roteiro · Transporte"]
    end

    subgraph Outputs["Renderers: Saídas"]
        O1["Tela 1"]
        O2["Tela 2"]
        OS["Retorno (palco)"]
    end

    UI -- "commands" --> SE
    SE --> RR
    SE --> BG
    SE --> OV
    SE -- "state:changed" --> UI
    SE -- "screen:render (camadas)" --> O1 & O2 & OS
    O1 & O2 -- "playback:tick" --> CLK
    DM --> OWM --> Outputs
```

### Regras
1. **Main é a fonte da verdade** (`ShowState`). A UI só despacha **comandos**.
2. **Saídas são "burras"**: recebem `ScreenRenderState` (as 5 camadas) e desenham.
3. **Contratos únicos** em `src/shared`, validados com Zod na fronteira IPC.
4. **Segurança**: `contextIsolation`, `sandbox`, sem `nodeIntegration`; arquivos via protocolo `hub-media://` (com suporte a *range requests* para vídeo).

---

## 5. Estrutura de pastas

```
hub_slide/
├─ electron.vite.config.ts
├─ electron-builder.yml
├─ drizzle.config.ts
├─ tsconfig.json / tsconfig.node.json / tsconfig.web.json
├─ package.json
├─ resources/                       # ícone, fundos padrão, modelos de evento
│  ├─ backgrounds/
│  └─ templates/                    # formatura.json, culto.json, corporativo.json …
├─ docs/ARCHITECTURE.md
├─ src/
│  ├─ shared/
│  │  ├─ domain/
│  │  │  ├─ media.ts                # MediaItem e variantes
│  │  │  ├─ text.ts                 # TextContent, quebra em slides
│  │  │  ├─ theme.ts                # Theme
│  │  │  ├─ screen.ts               # ScreenConfig, ScreenGroup, ScreenRole
│  │  │  ├─ background.ts           # IdleBackground
│  │  │  ├─ overlay.ts              # Announcement, Timer, Logo
│  │  │  ├─ target.ts               # ScreenTarget
│  │  │  ├─ rundown.ts              # Roteiro / RundownItem
│  │  │  ├─ project.ts              # Project, EventTemplate
│  │  │  └─ show-state.ts           # ShowState, ScreenRenderState
│  │  └─ ipc/
│  │     ├─ contract.ts             # comandos (Zod)
│  │     └─ events.ts               # eventos main → renderer
│  │
│  ├─ main/
│  │  ├─ index.ts
│  │  ├─ app/container.ts           # composição dos serviços
│  │  ├─ windows/
│  │  │  ├─ control-window.ts
│  │  │  └─ output-window-manager.ts
│  │  ├─ engine/
│  │  │  ├─ show-engine.ts          # reducer: comando → novo ShowState
│  │  │  ├─ target-resolver.ts      # ScreenTarget → screenIds[]
│  │  │  ├─ layer-composer.ts       # monta ScreenRenderState por tela
│  │  │  └─ playback-clock.ts       # sincronia de vídeo entre telas
│  │  ├─ services/
│  │  │  ├─ display-manager.ts      # detecção + hotplug
│  │  │  ├─ background-service.ts   # fundo de espera por tela
│  │  │  ├─ overlay-service.ts      # avisos, cronômetro, logo
│  │  │  ├─ audio-service.ts        # trilha de fundo
│  │  │  ├─ project-service.ts
│  │  │  ├─ media-service.ts        # import, ffprobe, thumbs
│  │  │  ├─ slide-importer.ts       # PDF → imagens
│  │  │  └─ shortcut-service.ts
│  │  ├─ ipc/router.ts + handlers/
│  │  ├─ protocol/hub-media.ts
│  │  ├─ remote/                    # (fase 2) Fastify + WS
│  │  └─ db/ (client.ts, schema.ts, migrations/)
│  │
│  ├─ preload/ (index.ts, api.ts)   # window.hub tipado
│  │
│  └─ renderer/
│     ├─ control/src/
│     │  ├─ app/                    # rotas: welcome, project, settings
│     │  ├─ features/
│     │  │  ├─ welcome/             # boas-vindas, detectar telas, escolher modelo de evento
│     │  │  ├─ library/             # abas: Slides, Vídeos, Imagens, Áudios, Textos
│     │  │  ├─ text-editor/         # editor de textos com quebra em slides + tema
│     │  │  ├─ screen-map/          # cartões de tela: preview, status, Tela preta, Limpar, dropzone
│     │  │  ├─ send-to/             # botão/menu "Enviar para ▾" (tela, grupo, todas)
│     │  │  ├─ rundown/             # roteiro com destino por item, Anterior/Próximo
│     │  │  ├─ backgrounds/         # escolher fundo de espera por tela
│     │  │  ├─ overlays/            # avisos, cronômetro, logo
│     │  │  ├─ themes/              # editor de temas
│     │  │  ├─ transport/           # play/pause, seek, volume, "Controlando: Tela X"
│     │  │  ├─ settings/            # telas, grupos, destinos padrão, atalhos
│     │  │  └─ projects/            # recentes, salvar, exportar
│     │  ├─ stores/ (show.store.ts, ui.store.ts)
│     │  ├─ components/ui/          # shadcn
│     │  └─ hooks/
│     │
│     └─ output/src/
│        ├─ OutputRoot.tsx          # lê ?screen=… e escuta screen:render
│        ├─ layers/
│        │  ├─ BackgroundLayer.tsx
│        │  ├─ MediaLayer.tsx       # Video / Image / Slide
│        │  ├─ TextLayer.tsx
│        │  ├─ OverlayLayer.tsx     # ticker, timer, logo
│        │  └─ BlackoutLayer.tsx
│        └─ stage/StageView.tsx     # tela de retorno
│
└─ tests/ (unit/, e2e/)
```

---

## 6. Modelo de domínio

```ts
// ---------- Telas ----------
export type ScreenRole = 'projection' | 'stage'; // projeção ou retorno/palco

export interface ScreenConfig {
  id: string;
  displayId: number;
  name: string;            // "Tela 1"
  description: string;     // "Data show esquerdo"
  role: ScreenRole;
  enabled: boolean;
  bounds: { width: number; height: number };
  idleBackground: IdleBackground;  // fundo de espera desta tela
  defaultThemeId?: string;
}

export interface ScreenGroup {
  id: string;
  name: string;            // "Laterais"
  screenIds: string[];
}

// ---------- Fundo de espera ----------
export type IdleBackground =
  | { type: 'color'; color: string }
  | { type: 'image'; mediaId: string; fit: 'cover' | 'contain' }
  | { type: 'video'; mediaId: string; loop: true; muted: true }
  | { type: 'logo'; mediaId: string; color: string };

// ---------- Conteúdo ----------
export type MediaKind = 'slide' | 'video' | 'image' | 'audio' | 'text';

export interface MediaItem {
  id: string;
  projectId: string | null;   // null = biblioteca global (reutilizável)
  kind: MediaKind;
  title: string;
  tags: string[];             // "formatura", "abertura", "louvor"…
  sourcePath?: string;
  thumbnailPath?: string;
  durationMs?: number;
  width?: number; height?: number;
  pages?: string[];           // slides
  text?: TextContent;
  defaultTarget?: ScreenTarget;
}

export interface TextContent {
  raw: string;                // texto completo
  slides: string[];           // quebrado por linha em branco / limite de linhas
  themeId?: string;
}

export interface Theme {
  id: string;
  name: string;
  font: { family: string; size: number; weight: number; color: string };
  shadow?: { color: string; blur: number };
  align: 'left' | 'center' | 'right';
  position: 'top' | 'middle' | 'bottom' | 'lower-third';
  background?: IdleBackground; // fundo do texto (opcional)
}

// ---------- Overlays ----------
export interface Announcement { id: string; text: string; style: 'ticker' | 'banner'; }
export interface Timer { id: string; mode: 'countdown' | 'stopwatch' | 'clock'; targetMs?: number; }

// ---------- Roteiro ----------
export interface RundownItem {
  id: string;
  order: number;
  mediaId: string;
  label: string;              // "Abertura", "Entrega de diplomas"
  notes?: string;             // aparece na tela de retorno
  target: ScreenTarget;       // para qual(is) tela(s) vai
  autoAdvanceMs?: number;
}

// ---------- Estado ao vivo ----------
export interface ScreenRenderState {
  screenId: string;
  background: IdleBackground;
  media?: { mediaId: string; page?: number; playback?: PlaybackState };
  text?: { content: string; themeId: string };
  overlays: { announcementId?: string; timerId?: string; logo?: boolean };
  blackout: boolean;
  status: 'live' | 'idle' | 'black' | 'disconnected';
}

export interface ShowState {
  projectId: string | null;
  presentation: 'idle' | 'paused' | 'live';
  screens: Record<string, ScreenRenderState>;
  preview: { mediaId?: string; target?: ScreenTarget }; // pré-visualização antes de ir ao ar
  rundownCursor: number | null;
  controlledScreenId: string | null;
  globalBlackout: boolean;
}
```

---

## 7. IPC tipado

```ts
export const commands = {
  // envio
  'show:send':          { input: z.object({ mediaId: z.string(), target: ScreenTargetSchema, page: z.number().optional() }) },
  'show:sendText':      { input: z.object({ mediaId: z.string(), slideIndex: z.number(), target: ScreenTargetSchema }) },
  'show:clear':         { input: z.object({ target: ScreenTargetSchema }) },   // volta ao fundo de espera
  'show:blackout':      { input: z.object({ target: ScreenTargetSchema, on: z.boolean() }) },
  'show:next':          { input: z.void() },
  'show:prev':          { input: z.void() },
  // fundo de espera
  'background:set':     { input: z.object({ target: ScreenTargetSchema, background: IdleBackgroundSchema }) },
  // overlays
  'overlay:announce':   { input: z.object({ announcementId: z.string().nullable(), target: ScreenTargetSchema }) },
  'overlay:timer':      { input: z.object({ timerId: z.string().nullable(), target: ScreenTargetSchema }) },
  // playback
  'playback:toggle':    { input: z.object({ target: ScreenTargetSchema }) },
  'playback:seek':      { input: z.object({ target: ScreenTargetSchema, positionMs: z.number() }) },
  // telas
  'screens:detect':     { input: z.void(), output: z.array(ScreenConfigSchema) },
  'screens:update':     { input: ScreenConfigSchema.partial().extend({ id: z.string() }) },
  'groups:save':        { input: ScreenGroupSchema },
  // projeto / mídia
  'media:import':       { input: z.object({ paths: z.array(z.string()) }), output: z.array(MediaItemSchema) },
  'project:create':     { input: z.object({ name: z.string(), templateId: z.string().optional() }), output: ProjectSchema },
  'project:open':       { input: z.object({ id: z.string() }), output: ProjectSchema },
} as const;

export const events = {
  'state:changed':   ShowStateSchema,          // → controle
  'screens:changed': z.array(ScreenConfigSchema),
  'screen:render':   ScreenRenderStateSchema,  // → cada janela de saída
  'playback:sync':   PlaybackStateSchema,
} as const;
```

---

## 8. Fluxos principais

### 8.1 Enviar vídeo para uma tela ou para todas
```mermaid
sequenceDiagram
    participant Op as Operador
    participant C as Controle
    participant E as ShowEngine
    participant R as TargetResolver
    participant T1 as Tela 1
    participant T2 as Tela 2

    Op->>C: "Enviar para ▾" → Todas
    C->>E: show:send {mediaId, target: all}
    E->>R: resolve(all)
    R-->>E: [tela-1, tela-2] (ignora telas de retorno)
    E->>E: PlaybackClock.start(grupo)
    E->>T1: screen:render (media = vídeo, áudio ON)
    E->>T2: screen:render (media = vídeo, muted)
    E-->>C: state:changed
```

### 8.2 Limpar → fundo de espera
`show:clear {target}` remove Mídia e Texto das telas resolvidas; o `LayerComposer` renderiza apenas o `idleBackground` de cada tela (ex.: Tela 1 = logo da formatura, Tela 2 = vídeo em loop do campus).

### 8.3 Sincronia de vídeo em várias telas
- `PlaybackClock` define `startedAt` comum; cada saída corrige drift > 80 ms.
- Áudio sai apenas da **tela mestre** do destino (configurável) ou do `AudioService`.

### 8.4 Hotplug
`DisplayManager` reage a `display-added/removed`, reassocia a `ScreenConfig` salva e reidrata a janela com o último `ScreenRenderState`. Tela ausente → `disconnected` no mapa.

### 8.5 Atalhos padrão (configuráveis)
| Tecla | Ação |
|---|---|
| Espaço | Play/Pausa (tela controlada) |
| ← / → | Slide/item anterior / próximo |
| Enter | Enviar pré-visualização ao vivo |
| 1–9 | Selecionar tela controlada |
| 0 | Selecionar "Todas" |
| B / Shift+B | Tela preta (controlada / geral) |
| Esc / Shift+Esc | Limpar → fundo de espera (controlada / todas) |
| A | Liga/desliga aviso |
| T | Liga/desliga cronômetro |

---

## 9. Telas da UI (controle)

| Rota | Conteúdo |
|---|---|
| `/welcome` | Boas-vindas, **Detectar telas**, criar projeto a partir de **modelo de evento**, recentes |
| `/project/:id` | Layout principal: **Biblioteca** (esq.) · **Mapa de telas** com preview e fundo de cada tela (centro) · **Roteiro** com destino por item (dir.) · **Transporte** (rodapé) |
| `/project/:id/text/:mediaId` | Editor de texto com quebra em slides e tema |
| `/settings/screens` | Nome, papel, resolução, **fundo de espera**, tema padrão por tela |
| `/settings/groups` | Grupos de telas |
| `/settings/defaults` | Destino padrão por tipo de mídia, atalhos |
| `/settings/themes` | Temas |

---

## 10. Persistência

- SQLite em `userData/hub-slide.db` (Drizzle + migrations).
- Tabelas: `projects`, `media_items`, `rundown_items`, `screen_configs`, `screen_groups`, `themes`, `announcements`, `timers`, `settings`.
- **Biblioteca global** (reutilizável entre eventos) + mídia por projeto.
- Arquivos em `userData/library/` e `userData/projects/<id>/`; thumbs em `…/thumbs/`.
- Autosave com debounce; exportar/importar `.hubslide` (zip).

---

## 11. Roadmap

| Fase | Entrega |
|---|---|
| 1 · Base | Scaffold electron-vite + React + Tailwind + shadcn, IPC tipado, preload seguro |
| 2 · Telas | DisplayManager, janelas de saída com camadas, **fundo de espera por tela**, tela preta/limpar |
| 3 · Destino | `TargetResolver`, **Enviar para** (tela / grupo / todas), grupos de telas |
| 4 · Biblioteca | Import vídeo/imagem/PDF, `hub-media://`, thumbnails, busca, tags |
| 5 · Mapa de telas | Drag & drop, preview ao vivo, controle por tela |
| 6 · Roteiro | Itens com destino, Anterior/Próximo, atalhos, pré-visualização |
| 7 · Textos & Temas | Editor com quebra em slides, temas |
| 8 · Overlays | Avisos/letreiro, cronômetro, logo |
| 9 · Vídeo multi-tela | PlaybackClock, áudio mestre, trilha de fundo |
| 10 · Projetos | Modelos de evento, autosave, recentes, export |
| 11 · Retorno | Tela de palco (atual + próximo + timer + notas) |
| 12 · Extensões | Controle remoto web, pacotes (Bíblia, letras), OBS/NDI |
| 13 · Distribuição | electron-builder, auto-update, E2E |
