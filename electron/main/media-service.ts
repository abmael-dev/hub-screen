import { dialog, type BrowserWindow } from 'electron'
import { copyFile, stat } from 'node:fs/promises'
import { basename, extname, join } from 'node:path'
import { uid } from '../../src/shared/engine'
import type { MediaItem, MediaKind } from '../../src/shared/types'
import { paths } from './persistence'
import { mediaUrl } from './media-protocol'
import type { StateService } from './state-service'

const SLIDE = ['.pdf']
const VIDEO = ['.mp4', '.m4v', '.webm', '.mov', '.mkv', '.ogv']
const IMAGE = ['.jpg', '.jpeg', '.jfif', '.png', '.gif', '.webp', '.bmp', '.svg']

function kindOf(file: string): MediaKind | null {
  const ext = extname(file).toLowerCase()
  if (SLIDE.includes(ext)) return 'slide'
  if (VIDEO.includes(ext)) return 'video'
  if (IMAGE.includes(ext)) return 'image'
  return null
}

const GRADIENT = {
  slide: 'linear-gradient(135deg,#181b26,#2d2a54)',
  video: 'linear-gradient(135deg,#1d2a4a,#3b2f7a)',
  image: 'linear-gradient(135deg,#2a2f4a,#4a3f7a)'
} as const

/** Importação de mídia: copia para a biblioteca do app e registra no estado. */
export class MediaService {
  constructor(private state: StateService) {}

  async importPaths(filePaths: string[]): Promise<MediaItem[]> {
    const items: MediaItem[] = []
    for (const src of filePaths) {
      const kind = kindOf(src)
      if (!kind || kind === 'text') continue
      try {
        const st = await stat(src)
        if (!st.isFile()) continue
        const id = uid()
        const fileName = `${id}${extname(src).toLowerCase()}`
        await copyFile(src, join(paths.library, fileName))
        items.push({ id, kind, title: basename(src), gradient: GRADIENT[kind], src: mediaUrl(fileName) })
      } catch (err) {
        console.error('[media] falha ao importar', src, err)
      }
    }
    if (items.length) this.state.dispatch({ type: 'addMedia', items })
    return items
  }

  async importDialog(parent?: BrowserWindow): Promise<MediaItem[]> {
    const opts: Electron.OpenDialogOptions = {
      title: 'Importar mídia',
      properties: ['openFile', 'multiSelections'],
      filters: [
        { name: 'Slides (PDF), vídeos e imagens', extensions: [...SLIDE, ...VIDEO, ...IMAGE].map((e) => e.slice(1)) },
        { name: 'Slides (PDF)', extensions: SLIDE.map((e) => e.slice(1)) },
        { name: 'Vídeos', extensions: VIDEO.map((e) => e.slice(1)) },
        { name: 'Imagens', extensions: IMAGE.map((e) => e.slice(1)) },
        { name: 'Todos os arquivos', extensions: ['*'] }
      ]
    }
    const res = parent ? await dialog.showOpenDialog(parent, opts) : await dialog.showOpenDialog(opts)
    if (res.canceled) return []
    return this.importPaths(res.filePaths)
  }
}
