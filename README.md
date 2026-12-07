# Hub Screen

Aplicativo desktop local para **controle de projeção em múltiplas telas** (projetores, TVs, painéis de LED e monitores) pensado para eventos, formaturas, palestras, cultos e apresentações ao vivo.

## Principais recursos

- **Múltiplas saídas em tempo real:** detecta monitores e projetores automaticamente — monitores externos abrem em tela cheia e o monitor principal abre como janela flutuante para nunca cobrir o painel de controle.
- **Biblioteca pronta e extensível:** organize e importe **Vídeos**, **Imagens**, **Slides** e **Textos**, com controle de **Repetição (Loop)** e **Som / Mudo** por tela.
- **Arraste direto para a tela:** arraste qualquer mídia da biblioteca e solte em qualquer parte do card da tela desejada.
- **Roteiro por etapa:** monte a sequência do evento definindo o que cada tela exibe em cada passo e conduza tudo com **Iniciar roteiro**, **Anterior** e **Próximo**.
- **Operação local:** seus projetos e mídias ficam salvos localmente no computador, sem depender de internet ou login.

## Download e instalação (Windows)

1. Acesse a aba **[Releases](https://github.com/abmael-dev/hub_screen/releases)** deste repositório.
2. Baixe a opção desejada para Windows (x64):
   - **Instalador:** `Hub Screen Setup 0.1.0.exe` (instala no computador, cria atalhos e desinstalador).
   - **Portátil:** `Hub Screen 0.1.0.exe` (executa direto, sem precisar instalar).
3. Na primeira execução, caso o Windows SmartScreen exiba um alerta por ser um build sem certificado digital, clique em **Mais informações** → **Executar assim mesmo**.

## Rodar ou gerar o instalador localmente

Pré-requisito: **Node.js 20+**.

```bash
# Instalar dependências
npm install

# Rodar o aplicativo desktop (Electron)
npm run dev

# Rodar apenas no navegador (http://localhost:5173)
npm run dev:web

# Gerar o instalador Windows na pasta release/
npm run dist:win
```

## Licença

Consulte o arquivo [license](./license).
