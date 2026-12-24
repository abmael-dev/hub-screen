import { app, BrowserWindow, globalShortcut } from 'electron'
import { DisplayManager } from './display-manager'
import { registerIpc } from './ipc'
import { handleMediaProtocol, registerMediaScheme } from './media-protocol'
import { MediaService } from './media-service'
import { OutputManager } from './output-manager'
import { ensureDirs, flush } from './persistence'
import { StateService } from './state-service'
import { createControlWindow } from './windows'

// precisa acontecer antes do app.ready
registerMediaScheme()
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required')

const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
  process.exit(0)
}

let control: BrowserWindow | null = null

async function bootstrap() {
  ensureDirs()
  handleMediaProtocol()

  const state = new StateService()
  await state.init()

  const displays = new DisplayManager(state)
  displays.init()
  displays.autoAssign()

  const media = new MediaService(state)
  const outputs = new OutputManager(state, displays)
  outputs.init()

  registerIpc({ state, media, displays, outputs })

  control = createControlWindow()
  control.on('closed', () => {
    control = null
    outputs.closeAll()
    app.quit()
  })

  // atalhos globais (funcionam mesmo com o foco em outro programa)
  globalShortcut.register('CommandOrControl+Shift+B', () =>
    state.dispatch({ type: 'setGlobalBlackout', on: !state.get().globalBlackout }))
  globalShortcut.register('CommandOrControl+Shift+Right', () => state.dispatch({ type: 'nextRundown' }))
  globalShortcut.register('CommandOrControl+Shift+Left', () => state.dispatch({ type: 'prevRundown' }))
}

app.on('second-instance', () => {
  if (control) { if (control.isMinimized()) control.restore(); control.focus() }
})

app.whenReady().then(bootstrap).catch((err) => {
  console.error('[hub-screen] falha ao iniciar', err)
  app.quit()
})

app.on('will-quit', () => globalShortcut.unregisterAll())

let flushed = false
app.on('before-quit', (e) => {
  if (flushed) return
  e.preventDefault()
  flushed = true
  flush()
    .catch((err) => console.error('[hub-screen] falha ao salvar estado', err))
    .finally(() => app.quit())
})

app.on('window-all-closed', () => app.quit())
