"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
electron_1.contextBridge.exposeInMainWorld('filly', {
    minimize: () => electron_1.ipcRenderer.invoke('window:minimize'),
    hide: () => electron_1.ipcRenderer.invoke('window:hide'),
    close: () => electron_1.ipcRenderer.invoke('window:close'),
    toggleAlwaysOnTop: () => electron_1.ipcRenderer.invoke('window:toggle-always-on-top'),
    getSystemInfo: () => electron_1.ipcRenderer.invoke('system:info'),
    getSettings: () => electron_1.ipcRenderer.invoke('settings:get'),
    saveSettings: (settings) => electron_1.ipcRenderer.invoke('settings:save', settings),
    getApiKey: () => electron_1.ipcRenderer.invoke('key:get'),
    setApiKey: (apiKey) => electron_1.ipcRenderer.invoke('key:set', apiKey),
    getSpotifyToken: () => electron_1.ipcRenderer.invoke('spotify:get-token'),
    setSpotifyToken: (token) => electron_1.ipcRenderer.invoke('spotify:set-token', token),
    loadHistory: () => electron_1.ipcRenderer.invoke('history:load'),
    saveHistory: (list) => electron_1.ipcRenderer.invoke('history:save', list),
    captureScreen: () => electron_1.ipcRenderer.invoke('screen:capture'),
    chat: (req) => electron_1.ipcRenderer.invoke('ai:chat', req),
    onChatChunk: (cb) => {
        const listener = (_event, payload) => cb(payload);
        electron_1.ipcRenderer.on('ai:chat:chunk', listener);
        return () => electron_1.ipcRenderer.removeListener('ai:chat:chunk', listener);
    },
    onChatTool: (cb) => {
        const listener = (_event, payload) => cb(payload);
        electron_1.ipcRenderer.on('ai:chat:tool', listener);
        return () => electron_1.ipcRenderer.removeListener('ai:chat:tool', listener);
    },
    transcribe: (req) => electron_1.ipcRenderer.invoke('ai:transcribe', req),
    tts: (req) => electron_1.ipcRenderer.invoke('ai:tts', req),
    onVoiceTrigger: (cb) => {
        const listener = () => cb();
        electron_1.ipcRenderer.on('voice:trigger', listener);
        return () => electron_1.ipcRenderer.removeListener('voice:trigger', listener);
    },
});
