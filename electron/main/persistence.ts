import { app } from 'electron'
import { existsSync, mkdirSync } from 'node:fs'
import { readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { AppState } from '../../src/shared/engine'

/** Diretórios do app em userData (o nome hub-slide.json é mantido por compatibilidade). */
export const paths = {
  get root() { return app.getPath('userData') },
  get library() { return join(app.getPath('userData'), 'library') },
  get stateFile() { return join(app.getPath('userData'), 'hub-slide.json') }
}

export function ensureDirs() {
  if (!existsSync(paths.library)) mkdirSync(paths.library, { recursive: true })
}

const SCHEMA_VERSION = 1

interface FileShape {
  version: number
  savedAt: string
  state: AppState
}

export async function loadState(): Promise<AppState | null> {
  try {
    const raw = await readFile(paths.stateFile, 'utf8')
    const data = JSON.parse(raw) as FileShape
    if (data.version !== SCHEMA_VERSION || !data.state) return null
    return data.state
  } catch {
    return null
  }
}

/** Escrita atômica: grava em .tmp e renomeia (evita arquivo corrompido em queda de energia). */
async function writeAtomic(file: string, content: string) {
  const tmp = `${file}.tmp`
  await writeFile(tmp, content, 'utf8')
  await rename(tmp, file)
}

let timer: NodeJS.Timeout | null = null
let pending: AppState | null = null

export function saveStateDebounced(state: AppState, delayMs = 400) {
  pending = state
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => {
    flush().catch((err) => console.error('[persistence] falha ao salvar estado', err))
  }, delayMs)
}

export async function flush() {
  if (timer) { clearTimeout(timer); timer = null }
  if (!pending) return
  const data: FileShape = { version: SCHEMA_VERSION, savedAt: new Date().toISOString(), state: pending }
  pending = null
  await writeAtomic(paths.stateFile, JSON.stringify(data, null, 2))
}
