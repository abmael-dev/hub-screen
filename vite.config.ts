import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

function pptxDevPlugin(): Plugin {
  return {
    name: 'hub-pptx-dev-converter',
    configureServer(server) {
      server.middlewares.use('/__hub/convert-pptx', async (req, res) => {
        if (req.method !== 'POST') { res.statusCode = 405; res.end(); return }
        const work = await mkdtemp(join(tmpdir(), 'hub-web-pptx-'))
        try {
          const chunks: Buffer[] = []
          for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk))
          const inPptx = join(work, 'input.pptx')
          const outPdf = join(work, 'output.pdf')
          await writeFile(inPptx, Buffer.concat(chunks))

          const esc = (p: string) => p.replace(/'/g, "''")
          const ps = `
$ErrorActionPreference = 'Stop'
$ppt = New-Object -ComObject PowerPoint.Application
try {
  $ppt.DisplayAlerts = 1
  $pres = $ppt.Presentations.Open('${esc(inPptx)}', -1, 0, 0)
  try {
    try { $pres.ExportAsFixedFormat('${esc(outPdf)}', 2) } catch { $pres.SaveAs('${esc(outPdf)}', 32) }
  } finally { $pres.Close() }
} finally { $ppt.Quit() }
`
          await execFileAsync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], { timeout: 60000 })
          if (!existsSync(outPdf)) throw new Error('PDF não gerado')
          const pdfBytes = await readFile(outPdf)
          res.statusCode = 200
          res.setHeader('Content-Type', 'application/pdf')
          res.end(pdfBytes)
        } catch (err) {
          console.error('[pptx-dev] falha na conversão:', err)
          res.statusCode = 500
          res.end('Falha ao converter PPTX')
        } finally {
          await rm(work, { recursive: true, force: true }).catch(() => {})
        }
      })
    }
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), pptxDevPlugin()],
  server: { watch: { ignored: ['**/release/**', '**/out/**'] } },
  resolve: { alias: { '@': new URL('./src', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1') } },
  build: {
    rollupOptions: {
      input: {
        control: new URL('./index.html', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'),
        output: new URL('./output.html', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
      }
    }
  }
})
