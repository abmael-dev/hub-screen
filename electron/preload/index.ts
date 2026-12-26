import { contextBridge, ipcRenderer, webUtils, type IpcRendererEvent } from 'electron'
import type { AppState, Command } from '../../src/shared/engine'
import { IPC, type DisplayInfo, type HubApi } from '../../src/shared/hub-api'

function on<T>(channel: string, cb: (payload: T) => void) {
  const listener = (_e: IpcRendererEvent, payload: T) => cb(payload)
  ipcRenderer.on(channel, listener)
  return () => { ipcRenderer.removeListener(channel, listener) }
}

const api: HubApi = {
  platform: process.platform,
  getState: () => ipcRenderer.invoke(IPC.getState),
  command: (cmd: Command) => ipcRenderer.invoke(IPC.command, cmd),
  onState: (cb) => on<AppState>(IPC.state, cb),

  importPaths: (paths) => ipcRenderer.invoke(IPC.importPaths, paths),
  pickDialog: () => ipcRenderer.invoke(IPC.pickDialog),
  importDialog: () => ipcRenderer.invoke(IPC.importDialog),
  pathForFile: (file) => webUtils.getPathForFile(file),

  getDisplays: () => ipcRenderer.invoke(IPC.getDisplays),
  onDisplays: (cb) => on<DisplayInfo[]>(IPC.displays, cb),
  detectScreens: () => ipcRenderer.invoke(IPC.detect),

  getOutputsOpen: () => ipcRenderer.invoke(IPC.getOutputsOpen),
  setOutputsOpen: (open) => ipcRenderer.invoke(IPC.setOutputsOpen, open),
  openOutput: (id) => ipcRenderer.invoke(IPC.openOutput, id),
  onOutputs: (cb) => on<boolean>(IPC.outputs, cb),

  getDefaultProjectsDir: () => ipcRenderer.invoke(IPC.getDefaultProjectsDir),
  chooseProjectsDir: () => ipcRenderer.invoke(IPC.chooseProjectsDir),

  windowMinimize: () => ipcRenderer.invoke(IPC.windowMinimize),
  windowToggleMaximize: () => ipcRenderer.invoke(IPC.windowToggleMaximize),
  windowClose: () => ipcRenderer.invoke(IPC.windowClose),
  windowIsMaximized: () => ipcRenderer.invoke(IPC.windowIsMaximized),
  onWindowMaximized: (cb) => on<boolean>(IPC.windowMaximizedChanged, cb)
}

contextBridge.exposeInMainWorld('hub', api)
