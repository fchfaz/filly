import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('filly', {
  minimize: () => ipcRenderer.invoke('window:minimize'),
  hide: () => ipcRenderer.invoke('window:hide'),
  close: () => ipcRenderer.invoke('window:close'),
  toggleAlwaysOnTop: () => ipcRenderer.invoke('window:toggle-always-on-top'),
  getSystemInfo: () => ipcRenderer.invoke('system:info'),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (settings: unknown) => ipcRenderer.invoke('settings:save', settings),
  getApiKey: () => ipcRenderer.invoke('key:get'),
  setApiKey: (apiKey: string) => ipcRenderer.invoke('key:set', apiKey),
  getSpotifyToken: () => ipcRenderer.invoke('spotify:get-token'),
  setSpotifyToken: (token: string) => ipcRenderer.invoke('spotify:set-token', token),
  loadHistory: () => ipcRenderer.invoke('history:load'),
  saveHistory: (list: unknown) => ipcRenderer.invoke('history:save', list),
  captureScreen: () => ipcRenderer.invoke('screen:capture'),
  chat: (req: unknown) => ipcRenderer.invoke('ai:chat', req),
  onChatChunk: (cb: (payload: { requestId?: string; delta: string }) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, payload: { requestId?: string; delta: string }) => cb(payload);
    ipcRenderer.on('ai:chat:chunk', listener);
    return () => ipcRenderer.removeListener('ai:chat:chunk', listener);
  },
  onChatTool: (cb: (payload: { requestId?: string; toolLog: { name: string; args: Record<string, unknown>; result: string } }) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, payload: { requestId?: string; toolLog: { name: string; args: Record<string, unknown>; result: string } }) => cb(payload);
    ipcRenderer.on('ai:chat:tool', listener);
    return () => ipcRenderer.removeListener('ai:chat:tool', listener);
  },
  transcribe: (req: unknown) => ipcRenderer.invoke('ai:transcribe', req),
  tts: (req: unknown) => ipcRenderer.invoke('ai:tts', req),
  onVoiceTrigger: (cb: () => void) => {
    const listener = () => cb();
    ipcRenderer.on('voice:trigger', listener);
    return () => ipcRenderer.removeListener('voice:trigger', listener);
  },
});
