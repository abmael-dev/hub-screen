import { BrowserWindow } from 'electron'
import { join } from 'node:path'
import { IPC } from '../../src/shared/hub-api'
import type { ScreenConfig } from '../../src/shared/types'

const preload = join(__dirname, '../preload/index.cjs')

export const isDev = !!process.env['ELECTRON_RENDERER_URL']
const appIcon = isDev ? join(__dirname, '../../public/logo.png') : join(__dirname, '../renderer/logo.png')

export function loadPage(win: BrowserWindow, page: 'index' | 'output', query: Record<string, string> = {}) {
  if (isDev) {
    const url = new URL(`${process.env['ELECTRON_RENDERER_URL']}/${page === 'index' ? '' : 'output.html'}`)
    for (const [k, v] of Object.entries(query)) url.searchParams.set(k, v)
    return win.loadURL(url.toString())
  }
  return win.loadFile(join(__dirname, `../renderer/${page}.html`), { query })
}

const secure: Electron.WebPreferences = {
  preload,
  contextIsolation: true,
  nodeIntegration: false,
  sandbox: true,
  autoplayPolicy: 'no-user-gesture-required'
}

export function createControlWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 600,
    show: false,
    frame: false,
    title: 'Hub Screen',
    icon: appIcon,
    backgroundColor: '#0c0d10',
    autoHideMenuBar: true,
    webPreferences: secure
  })
  const emitMax = () => {
    if (!win.isDestroyed()) win.webContents.send(IPC.windowMaximizedChanged, win.isMaximized() || win.isFullScreen())
  }
  win.on('maximize', emitMax)
  win.on('unmaximize', emitMax)
  win.on('enter-full-screen', emitMax)
  win.on('leave-full-screen', emitMax)
  win.once('ready-to-show', () => {
    win.maximize()
    win.show()
    emitMax()
  })
  // links externos nunca abrem nem navegam dentro do app
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', (e, url) => {
    const allowed = isDev ? url.startsWith(process.env['ELECTRON_RENDERER_URL'] ?? '') : url.startsWith('file://')
    if (!allowed) e.preventDefault()
  })
  void loadPage(win, 'index')
  return win
}

/** Janela de saída: tela cheia no monitor associado (inclusive no Monitor 1), ou janela flutuante se não houver monitor. */
export function createOutputWindow(sc: ScreenConfig, display?: Electron.Display, isPrimary = false): BrowserWindow {
  const base: Electron.BrowserWindowConstructorOptions = {
    title: `Hub Screen — ${sc.name}`,
    icon: appIcon,
    backgroundColor: '#000000',
    show: false,
    autoHideMenuBar: true,
    webPreferences: secure
  }
  const win = display
    ? new BrowserWindow({
        ...base,
        x: display.bounds.x,
        y: display.bounds.y,
        width: display.bounds.width,
        height: display.bounds.height,
        frame: false,
        fullscreen: true,
        skipTaskbar: !isPrimary,
        alwaysOnTop: !isPrimary
      })
    : new BrowserWindow({ ...base, width: 960, height: 540, useContentSize: true })

  if (display && !isPrimary) win.setAlwaysOnTop(true, 'screen-saver')
  win.once('ready-to-show', () => {
    if (isPrimary) win.show()
    else win.showInactive()
  })
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', (e, url) => {
    const allowed = isDev ? url.startsWith(process.env['ELECTRON_RENDERER_URL'] ?? '') : url.startsWith('file://')
    if (!allowed) e.preventDefault()
  })
  void loadPage(win, 'output', { screen: sc.id })
  return win
}
