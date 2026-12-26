# Hub Screen — Arquitetura

> **Hub Screen** é um aplicativo desktop de **apresentação ao vivo para múltiplas telas**
> (projetores, TVs e painéis de LED). Cada tela tem seu próprio conteúdo e **fundo de espera**,
> e o operador escolhe para qual tela, grupo de telas ou todas cada mídia vai.
>
> **100% TypeScript** e **100% offline** — processo principal, preload, UI de controle e janelas de saída.

---

## 1. Princípios

1. **Agnóstico de evento.** Formaturas, cultos, conferências, eventos corporativos, casamentos.
2. **Multi-tela de primeira classe.** Toda ação tem um **destino**: uma tela, um grupo ou todas.
3. **Nunca uma tela vazia.** Sem conteúdo no ar, a tela mostra seu **fundo de espera** (logo, cor ou imagem).
4. **Operação rápida ao vivo.** Atalhos de teclado, arrastar-e-soltar e preview ao vivo de cada saída.

## 2. Funcionalidades (v1.0.0)

| Área | Funcionalidade |
|---|---|
| **Telas** | Detecção automática de monitores/projetores com hotplug; até **6 telas**; nome, descrição, resolução, papel (projeção/retorno) e monitor físico por tela |
| | Monitor principal (Monitor 1) abre em **tela cheia** (`Esc` fecha a saída e volta ao controle) |
| | **Grupos de telas** salvos |
| | **Fundo de espera por tela**: logo, preto, grafite, branco ou imagem própria |
| | **Tela preta** por tela e geral; **Limpar** por tela e todas |
| **Conteúdo** | Importação de **slides (PDF)**, **vídeos** e **imagens** (diálogo ou arrastar arquivos) |
| | Controle de páginas de slide pelas setas (`←`/`→`) e botões `<` / `>` no card da tela |
| | **Loop**, play/pausa, seek, **volume por tela** (slider no hover) e áudio só na tela mestre |
| **Envio** | Arrastar mídia para um card de tela, zona "todas" ou grupo; menu "Enviar para"; duplo clique envia ao **destino padrão** |
| **Roteiro** | Etapas com configuração **por tela** (mídia, manter atual ou limpar); Iniciar / Anterior / Próximo / Recomeçar; reordenar e duplicar |
| **Projetos** | Perfil local do operador, lista de projetos recentes e modelos de evento |
| **Interface** | Painéis de biblioteca e roteiro recolhíveis, layout para notebook, barra de janela própria |

### Atalhos

| Tecla | Ação |
|---|---|
| Espaço | Play/pausa na tela controlada |
| ← / → | Slide anterior / próximo |
| ↑ / ↓ | Etapa anterior / próxima do roteiro |
| 1–9 / WASD | Selecionar tela controlada |
| R | Liga/desliga loop |
| M | Liga/desliga som |
| B / Shift+B | Tela preta (controlada / geral) |
| Esc / Shift+Esc | Limpar (controlada / todas) |
| Ctrl+B | Recolher/expandir biblioteca |
| Ctrl+Shift+B, Ctrl+Shift+← / → | Atalhos globais (funcionam com o foco em outro programa) |

---

## 3. Stack

| Camada | Tecnologia |
|---|---|
| Runtime desktop | **Electron** |
| Build / dev | **electron-vite** + **Vite** |
| UI | **React 19** + **TypeScript strict** |
| Estilo | **Tailwind CSS v4** + **lucide-react** |
| Estado | **Zustand** (espelho do estado do processo main) |
| Persistência | Arquivo JSON com escrita atômica em `userData` |
| Distribuição | **electron-builder** (NSIS + portátil no Windows) |
| Pacotes | **npm** |

---

## 4. Modelo de processos

```mermaid
flowchart LR
    subgraph Main["Processo main"]
        SS["StateService (fonte da verdade)"]
        DM["DisplayManager"]
        OM["OutputManager"]
        MS["MediaService"]
        PROTO["Protocolo hub-media://"]
        PER["persistence (JSON atômico)"]
    end

    subgraph Control["Renderer: Controle"]
        UI["Biblioteca · Mapa de telas · Roteiro · Transporte"]
    end

    subgraph Outputs["Renderers: Saídas"]
        O1["Tela 1"]
        O2["Tela 2"]
    end

    UI -- "hub:command" --> SS
    SS -- "hub:state" --> UI
    SS -- "hub:state" --> Outputs
    SS --> PER
    DM --> OM --> Outputs
    MS --> SS
    PROTO --> Outputs
```

### Regras

1. **O main é a fonte da verdade.** A UI só despacha **comandos** (`Command`); o reducer puro `applyCommand` em `src/shared/engine.ts` gera o próximo estado.
2. **Saídas são "burras":** recebem o estado completo e desenham apenas a própria tela (`?screen=<id>`).
3. **Reducer compartilhado:** o mesmo `engine.ts` roda no main (Electron) e no modo navegador (`npm run dev:web`, com `localStorage` + `BroadcastChannel`).
4. **Segurança:** `contextIsolation`, `sandbox`, sem `nodeIntegration`, `window.open` bloqueado; arquivos servidos por `hub-media://` restrito à pasta da biblioteca (sem path traversal) e com suporte a *range requests* para vídeo.
5. **Sincronia de vídeo:** cada tela calcula a posição a partir de `startedAt`/`pausedAt` compartilhados e corrige drift acima de 0,4 s.

---

## 5. Estrutura de pastas

```
hub-screen/
├─ electron.vite.config.ts        # build main / preload / renderer
├─ vite.config.ts                 # modo navegador (dev:web)
├─ electron-builder.yml           # instalador NSIS + portátil
├─ index.html                     # janela de controle
├─ output.html                    # janelas de saída
├─ public/                        # logo.png, favicon.png
├─ resources/                     # ícone e personalização do instalador NSIS
├─ electron/
│  ├─ main/
│  │  ├─ index.ts                 # bootstrap, instância única, atalhos globais
│  │  ├─ state-service.ts         # estado + dispatch + persistência
│  │  ├─ persistence.ts           # userData/hub-slide.json (escrita atômica)
│  │  ├─ display-manager.ts       # detecção de monitores e hotplug
│  │  ├─ output-manager.ts        # uma janela por tela de projeção ativa
│  │  ├─ windows.ts               # criação das janelas de controle e saída
│  │  ├─ media-service.ts         # importação de vídeos/imagens
│  │  ├─ media-protocol.ts        # protocolo hub-media://
│  │  └─ ipc.ts                   # handlers IPC
│  └─ preload/index.ts            # window.hub tipado
└─ src/
   ├─ shared/
   │  ├─ types.ts                 # domínio (telas, mídia, roteiro, estado ao vivo)
   │  ├─ engine.ts                # comandos + reducer puro
   │  ├─ seed.ts                  # estado inicial, fundos e migrações de dados
   │  └─ hub-api.ts               # contrato IPC (HubApi, canais)
   ├─ store/hub.ts                # Zustand + transporte (Electron ou navegador)
   ├─ components/                 # ScreenView, MediaPicker, Popover, Modal, WindowBar
   ├─ control/                    # App, Setup, Projects, Welcome, Library, ScreenMap,
   │                              # Rundown, RundownEditor, Transport, Settings
   ├─ output/main.tsx             # renderer das saídas
   └─ styles/globals.css
```

---

## 6. Modelo de domínio (resumo)

```ts
type ScreenTarget =
  | { type: 'screen'; screenId: string }
  | { type: 'group'; groupId: string }
  | { type: 'all' }

interface ScreenConfig {
  id: string; name: string; description: string
  width: number; height: number
  role: 'projection' | 'stage'
  enabled: boolean
  displayId?: number            // monitor físico; ausente = janela flutuante
  background: IdleBackground    // fundo de espera
}

interface ScreenLive {
  mediaId?: string; index: number; blackout: boolean
  playing: boolean; startedAt: number; pausedAt: number
  audio: boolean; volume?: number
}

interface RundownItem {
  id: string; label: string; subtitle: string
  mediaId: string; target: ScreenTarget
  screens?: Record<string, string>  // screenId -> mediaId | '__clear__'
}
```

Tipos completos em [`src/shared/types.ts`](../src/shared/types.ts) e comandos em [`src/shared/engine.ts`](../src/shared/engine.ts).

---

## 7. Persistência

- Estado salvo em `userData/hub-slide.json` (nome mantido por compatibilidade com instalações anteriores), com debounce de 400 ms e escrita atômica (`.tmp` + rename).
- Mídias importadas são **copiadas** para `userData/library/` e servidas por `hub-media://media/<arquivo>`.
- O estado "ao vivo" (telas no ar, cursor do roteiro, tela preta geral) **não** é persistido.
- Perfil do operador, lista de projetos e preferências de layout ficam no `localStorage` da janela de controle.

---

## 8. Scripts

| Comando | Descrição |
|---|---|
| `npm run dev` | App Electron em modo desenvolvimento |
| `npm run dev:web` | Versão navegador (sem Electron) |
| `npm run typecheck` | Checagem de tipos (main + renderer) |
| `npm run build` | Typecheck + build de produção em `out/` |
| `npm run dist:win` | Gera instalador e versão portátil em `release/` |

---

## 9. Próximos passos

- Projetos realmente isolados (biblioteca e roteiro por projeto, gravados na pasta escolhida)
- Tela de retorno (palco) com slide atual, próximo, cronômetro e notas
- Overlays: avisos/letreiro, cronômetro, logo
- Atalhos configuráveis e auto-update
