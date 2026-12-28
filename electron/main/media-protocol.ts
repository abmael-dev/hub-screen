import { protocol } from 'electron'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { basename, extname, join } from 'node:path'
import { Readable } from 'node:stream'
import { paths } from './persistence'

export const MEDIA_SCHEME = 'hub-media'

const MIME: Record<string, string> = {
  '.mp4': 'video/mp4', '.m4v': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime', '.mkv': 'video/x-matroska',
  '.ogv': 'video/ogg', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.jfif': 'image/jpeg', '.png': 'image/png',
  '.gif': 'image/gif', '.webp': 'image/webp', '.bmp': 'image/bmp',
  '.pdf': 'application/pdf',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4'
}

export const mediaUrl = (fileName: string) => `${MEDIA_SCHEME}://media/${encodeURIComponent(fileName)}`

/** Deve ser chamado ANTES de app.ready. */
export function registerMediaScheme() {
  protocol.registerSchemesAsPrivileged([
    { scheme: MEDIA_SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, bypassCSP: true, corsEnabled: true } }
  ])
}

/**
 * Serve arquivos da biblioteca: hub-media://media/<arquivo>
 * - impede path traversal (apenas basename dentro de userData/library)
 * - suporta Range (necessário para seek em vídeo)
 */
export function handleMediaProtocol() {
  protocol.handle(MEDIA_SCHEME, async (req) => {
    try {
      const url = new URL(req.url)
      const name = basename(decodeURIComponent(url.pathname))
      const file = join(paths.library, name)
      const { size } = await stat(file)
      const type = MIME[extname(name).toLowerCase()] ?? 'application/octet-stream'

      const range = req.headers.get('range')
      const m = range ? /bytes=(\d*)-(\d*)/.exec(range) : null
      if (m) {
        let start = m[1] ? Number(m[1]) : 0
        let end = m[2] ? Number(m[2]) : size - 1
        if (!m[1] && m[2]) { start = Math.max(0, size - Number(m[2])); end = size - 1 }
        end = Math.min(end, size - 1)
        if (start > end || start >= size) {
          return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } })
        }
        const body = Readable.toWeb(createReadStream(file, { start, end })) as ReadableStream
        return new Response(body, {
          status: 206,
          headers: {
            'Content-Type': type,
            'X-Content-Type-Options': 'nosniff',
            'Accept-Ranges': 'bytes',
            'Access-Control-Allow-Origin': '*',
            'Content-Range': `bytes ${start}-${end}/${size}`,
            'Content-Length': String(end - start + 1)
          }
        })
      }
      const body = Readable.toWeb(createReadStream(file)) as ReadableStream
      return new Response(body, {
        status: 200,
        headers: {
          'Content-Type': type,
          'X-Content-Type-Options': 'nosniff',
          'Accept-Ranges': 'bytes',
          'Access-Control-Allow-Origin': '*',
          'Content-Length': String(size)
        }
      })
    } catch {
      return new Response('Not found', { status: 404 })
    }
  })
}
