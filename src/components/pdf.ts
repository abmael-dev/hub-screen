import * as pdfjsLib from 'pdfjs-dist'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import workerCode from 'pdfjs-dist/build/pdf.worker.min.mjs?raw'

let workerInitialized = false
function ensureWorker() {
  if (workerInitialized) return
  workerInitialized = true
  try {
    const blob = new Blob([workerCode], { type: 'text/javascript' })
    const url = URL.createObjectURL(blob)
    pdfjsLib.GlobalWorkerOptions.workerPort = new Worker(url, { type: 'module' })
  } catch (err) {
    console.error('[pdf] falha ao iniciar worker', err)
  }
}

const docCache = new Map<string, Promise<PDFDocumentProxy>>()

function getPdfDoc(src: string): Promise<PDFDocumentProxy> {
  ensureWorker()
  let promise = docCache.get(src)
  if (!promise) {
    promise = fetch(src)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        return res.arrayBuffer()
      })
      .then((buf) => pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise)
      .catch((err) => {
        console.error('[pdf] falha ao abrir PDF', src, err)
        docCache.delete(src)
        throw err
      })
    docCache.set(src, promise)
  }
  return promise
}

export async function probePdfPages(src: string): Promise<number | undefined> {
  try {
    const doc = await getPdfDoc(src)
    return doc.numPages > 0 ? doc.numPages : undefined
  } catch {
    return undefined
  }
}

/**
 * Renderiza uma página do PDF em um canvas offscreen (com fundo branco padrão de papel)
 * e copia atomicamente para o canvas visível (evita piscar ao trocar slides com as setas).
 */
export async function renderPdfPage(
  src: string,
  pageIndex: number,
  targetCanvas: HTMLCanvasElement,
  maxWidth: number,
  signal?: AbortSignal
): Promise<void> {
  const doc = await getPdfDoc(src)
  if (signal?.aborted) return

  const pageNum = Math.min(doc.numPages, Math.max(1, pageIndex + 1))
  const page = await doc.getPage(pageNum)
  if (signal?.aborted) return

  const base = page.getViewport({ scale: 1 })
  const scale = Math.max(0.2, Math.min(3, maxWidth / Math.max(1, base.width)))
  const viewport = page.getViewport({ scale })

  const offscreen = document.createElement('canvas')
  offscreen.width = Math.max(1, Math.round(viewport.width))
  offscreen.height = Math.max(1, Math.round(viewport.height))
  const offCtx = offscreen.getContext('2d')
  if (!offCtx) return

  // Páginas PDF sem fundo explícito assumem papel branco
  offCtx.fillStyle = '#ffffff'
  offCtx.fillRect(0, 0, offscreen.width, offscreen.height)

  const renderTask = page.render({ canvas: offscreen, canvasContext: offCtx, viewport })
  if (signal) {
    signal.addEventListener('abort', () => { renderTask.cancel() }, { once: true })
  }

  try {
    await renderTask.promise
  } catch {
    return
  }
  if (signal?.aborted) return

  targetCanvas.width = offscreen.width
  targetCanvas.height = offscreen.height
  const ctx = targetCanvas.getContext('2d')
  if (!ctx) return
  ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height)
  ctx.drawImage(offscreen, 0, 0)
}
