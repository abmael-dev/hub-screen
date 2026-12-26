import { app, BrowserWindow, dialog, ipcMain } from 'electron'
import { join } from 'node:path'
import type { Command } from '../../src/shared/engine'
import { IPC } from '../../src/shared/hub-api'
import type { DisplayManager } from './display-manager'
import type { MediaService } from './media-service'
import type { OutputManager } from './output-manager'
import type { StateService } from './state-service'

interface Deps {
  state: StateService
  media: MediaService
  displays: DisplayManager
  outputs: OutputManager
}

function broadcast(channel: string, payload: unknown) {
  for (const w of BrowserWindow.getAllWindows()) {
    if (!w.isDestroyed()) w.webContents.send(channel, payload)
  }
}

export function registerIpc({ state, media, displays, outputs }: Deps) {
  ipcMain.handle(IPC.getState, () => state.get())
  ipcMain.handle(IPC.command, (_e, cmd: Command) => { state.dispatch(cmd) })

  ipcMain.handle(IPC.importPaths, (e, paths: unknown) => {
    if (!Array.isArray(paths) || !paths.every((p) => typeof p === 'string')) throw new Error('paths inválidos')
    return media.importPaths(paths, BrowserWindow.fromWebContents(e.sender) ?? undefined)
  })
  ipcMain.handle(IPC.pickDialog, (e) => media.pickDialog(BrowserWindow.fromWebContents(e.sender) ?? undefined))
  ipcMain.handle(IPC.importDialog, (e) => media.importDialog(BrowserWindow.fromWebContents(e.sender) ?? undefined))

  ipcMain.handle(IPC.getDisplays, () => displays.list())
  ipcMain.handle(IPC.detect, () => { displays.autoAssign() })

  ipcMain.handle(IPC.getOutputsOpen, () => outputs.isOpen())
  ipcMain.handle(IPC.setOutputsOpen, (_e, open: boolean) => outputs.setOpen(!!open))
  ipcMain.handle(IPC.openOutput, (_e, id: string) => outputs.openOne(String(id)))

  ipcMain.handle(IPC.getDefaultProjectsDir, () => join(app.getPath('documents'), 'Hub Screen', 'Projetos'))
  ipcMain.handle(IPC.chooseProjectsDir, async (e) => {
    const parent = BrowserWindow.fromWebContents(e.sender) ?? undefined
    const opts: Electron.OpenDialogOptions = {
      title: 'Escolher pasta para salvar os projetos',
      properties: ['openDirectory', 'createDirectory']
    }
    const res = parent ? await dialog.showOpenDialog(parent, opts) : await dialog.showOpenDialog(opts)
    return res.canceled || !res.filePaths[0] ? null : res.filePaths[0]
  })

  ipcMain.handle(IPC.windowMinimize, (e) => {
    BrowserWindow.fromWebContents(e.sender)?.minimize()
  })
  ipcMain.handle(IPC.windowToggleMaximize, (e) => {
    const win = BrowserWindow.fromWebContents(e.sender)
    if (!win) return
    if (win.isFullScreen()) {
      win.setFullScreen(false)
      win.unmaximize()
    } else if (win.isMaximized()) {
      win.unmaximize()
    } else {
      win.maximize()
    }
  })
  ipcMain.handle(IPC.windowClose, (e) => {
    BrowserWindow.fromWebContents(e.sender)?.close()
  })
  ipcMain.handle(IPC.windowIsMaximized, (e) => {
    const win = BrowserWindow.fromWebContents(e.sender)
    return win ? win.isMaximized() || win.isFullScreen() : true
  })

  // main → renderers
  state.on('change', (s) => broadcast(IPC.state, s))
  displays.on('change', (d) => broadcast(IPC.displays, d))
  outputs.on('change', (open) => broadcast(IPC.outputs, open))
}
