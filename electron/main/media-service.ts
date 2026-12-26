import { dialog, type BrowserWindow } from 'electron'
import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { copyFile, mkdtemp, readdir, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, extname, join } from 'node:path'
import { promisify } from 'node:util'
import { uid } from '../../src/shared/engine'
import type { MediaItem, MediaKind } from '../../src/shared/types'
import { paths } from './persistence'
import { mediaUrl } from './media-protocol'
import type { StateService } from './state-service'

const execFileAsync = promisify(execFile)

const SLIDE = ['.pdf', '.pptx']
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

function findSoffice(): string | null {
  const candidates = process.platform === 'win32'
    ? [
        'C:\\Program Files\\LibreOffice\\program\\soffice.exe',
        'C:\\Program Files (x86)\\LibreOffice\\program\\soffice.exe'
      ]
    : process.platform === 'darwin'
      ? ['/Applications/LibreOffice.app/Contents/MacOS/soffice', '/opt/homebrew/bin/soffice', '/usr/local/bin/soffice']
      : ['/usr/bin/soffice', '/usr/local/bin/soffice', '/snap/bin/libreoffice']
  for (const c of candidates) {
    if (existsSync(c)) return c
  }
  return process.platform === 'win32' ? null : 'soffice'
}

async function convertPptxWithLibreOffice(src: string, outPdf: string): Promise<boolean> {
  const bin = findSoffice()
  if (!bin) return false
  const work = await mkdtemp(join(tmpdir(), 'hub-pptx-'))
  try {
    await execFileAsync(bin, ['--headless', '--norestore', '--convert-to', 'pdf', '--outdir', work, src], { timeout: 60000 })
    const files = await readdir(work)
    const pdf = files.find((f) => f.toLowerCase().endsWith('.pdf'))
    if (!pdf) return false
    await copyFile(join(work, pdf), outPdf)
    return true
  } catch {
    return false
  } finally {
    await rm(work, { recursive: true, force: true }).catch(() => {})
  }
}

async function convertPptxWithPowerPoint(src: string, outPdf: string): Promise<boolean> {
  if (process.platform !== 'win32') return false
  const esc = (p: string) => p.replace(/'/g, "''")
  const ps = `
$ErrorActionPreference = 'Stop'
$ppt = New-Object -ComObject PowerPoint.Application
try {
  $ppt.DisplayAlerts = 1
  $pres = $ppt.Presentations.Open('${esc(src)}', -1, 0, 0)
  try {
    try {
      $pres.ExportAsFixedFormat('${esc(outPdf)}', 2)
    } catch {
      $pres.SaveAs('${esc(outPdf)}', 32)
    }
  } finally {
    $pres.Close()
  }
} finally {
  $ppt.Quit()
}
`
  try {
    await execFileAsync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], { timeout: 60000 })
    return existsSync(outPdf)
  } catch (err) {
    console.error('[media] PowerPoint COM falhou:', err)
    return false
  }
}

async function convertPptxToPdf(src: string, outPdf: string): Promise<boolean> {
  if (await convertPptxWithLibreOffice(src, outPdf)) return true
  if (await convertPptxWithPowerPoint(src, outPdf)) return true
  return false
}

/** Importação de mídia: copia para a biblioteca do app e registra no estado. */
export class MediaService {
  constructor(private state: StateService) {}

  async importPaths(filePaths: string[], parent?: BrowserWindow): Promise<MediaItem[]> {
    const items: MediaItem[] = []
    let pptxFailed = false

    for (const src of filePaths) {
      const kind = kindOf(src)
      if (!kind || kind === 'text') continue
      try {
        const st = await stat(src)
        if (!st.isFile()) continue
        const id = uid()
        const ext = extname(src).toLowerCase()

        if (ext === '.pptx') {
          const fileName = `${id}.pdf`
          const dest = join(paths.library, fileName)
          const ok = await convertPptxToPdf(src, dest)
          if (!ok) {
            pptxFailed = true
            continue
          }
          items.push({ id, kind: 'slide', title: basename(src), gradient: GRADIENT.slide, src: mediaUrl(fileName) })
          continue
        }

        const fileName = `${id}${ext}`
        await copyFile(src, join(paths.library, fileName))
        items.push({ id, kind, title: basename(src), gradient: GRADIENT[kind], src: mediaUrl(fileName) })
      } catch (err) {
        console.error('[media] falha ao importar', src, err)
      }
    }

    if (items.length) this.state.dispatch({ type: 'addMedia', items })

    if (pptxFailed) {
      const opts: Electron.MessageBoxOptions = {
        type: 'warning',
        title: 'Não foi possível converter o arquivo .pptx',
        message: 'Para importar apresentações .pptx diretamente, é necessário ter o Microsoft PowerPoint ou o LibreOffice instalado neste computador.',
        detail: 'Alternativa: exporte sua apresentação como PDF e importe o arquivo .pdf normalmente.'
      }
      if (parent) void dialog.showMessageBox(parent, opts)
      else void dialog.showMessageBox(opts)
    }

    return items
  }

  async pickDialog(parent?: BrowserWindow): Promise<string[]> {
    const opts: Electron.OpenDialogOptions = {
      title: 'Importar mídia',
      properties: ['openFile', 'multiSelections'],
      filters: [
        { name: 'Slides (PDF / PPTX), vídeos e imagens', extensions: [...SLIDE, ...VIDEO, ...IMAGE].map((e) => e.slice(1)) },
        { name: 'Slides (PDF e PPTX)', extensions: SLIDE.map((e) => e.slice(1)) },
        { name: 'Vídeos', extensions: VIDEO.map((e) => e.slice(1)) },
        { name: 'Imagens', extensions: IMAGE.map((e) => e.slice(1)) }
      ]
    }
    const res = parent ? await dialog.showOpenDialog(parent, opts) : await dialog.showOpenDialog(opts)
    return res.canceled ? [] : res.filePaths
  }

  async importDialog(parent?: BrowserWindow): Promise<MediaItem[]> {
    const paths = await this.pickDialog(parent)
    if (!paths.length) return []
    return this.importPaths(paths, parent)
  }
}
