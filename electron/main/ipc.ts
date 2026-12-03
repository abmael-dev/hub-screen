import { BrowserWindow, ipcMain } from 'electron'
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

  ipcMain.handle(IPC.importPaths, (_e, paths: unknown) => {
    if (!Array.isArray(paths) || !paths.every((p) => typeof p === 'string')) throw new Error('paths inválidos')
    return media.importPaths(paths)
  })
  ipcMain.handle(IPC.importDialog, (e) => media.importDialog(BrowserWindow.fromWebContents(e.sender) ?? undefined))

  ipcMain.handle(IPC.getDisplays, () => displays.list())
  ipcMain.handle(IPC.detect, () => { displays.autoAssign() })

  ipcMain.handle(IPC.getOutputsOpen, () => outputs.isOpen())
  ipcMain.handle(IPC.setOutputsOpen, (_e, open: boolean) => outputs.setOpen(!!open))
  ipcMain.handle(IPC.openOutput, (_e, id: string) => outputs.openOne(String(id)))

  // main → renderers
  state.on('change', (s) => broadcast(IPC.state, s))
  displays.on('change', (d) => broadcast(IPC.displays, d))
  outputs.on('change', (open) => broadcast(IPC.outputs, open))
}
