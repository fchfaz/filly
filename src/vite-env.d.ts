/// <reference types="vite/client" />

export interface SystemInfo {
  hostname: string;
  platform: string;
  cpuModel: string;
  cpuCores: number;
  memoryUsedGB: number;
  memoryTotalGB: number;
  memoryUsagePercent: number;
  uptimeMinutes: number;
  homeDir: string;
}

export interface ToolLog {
  name: string;
  args: Record<string, unknown>;
  result: string;
}

export interface Attachment {
  name: string;
  mimeType: string;
  data: string; // base64
}

export interface Message {
  role: 'user' | 'assistant';
  content: string;
  toolLogs?: ToolLog[];
  error?: boolean;
  attachments?: Array<{ name: string; mimeType: string }>;
}

export interface Conversation {
  id: string;
  title: string;
  messages: Message[];
  updatedAt: number;
}

export type Language = 'en' | 'id' | 'ja';

export interface AppSettings {
  shortcut: string;
  model: string;
  voiceEnabled: boolean;
  language: Language;
  voiceName: string;
  speechRate: number;
  persona: string;
}

export interface ChatResponse {
  reply: string;
  toolLogs: ToolLog[];
}

export interface FillyAPI {
  minimize: () => Promise<void>;
  hide: () => Promise<void>;
  close: () => Promise<void>;
  toggleAlwaysOnTop: () => Promise<boolean>;
  getSystemInfo: () => Promise<SystemInfo>;
  getSettings: () => Promise<AppSettings>;
  saveSettings: (settings: Partial<AppSettings>) => Promise<{ settings: AppSettings; shortcutOk: boolean }>;
  getApiKey: () => Promise<string>;
  setApiKey: (apiKey: string) => Promise<boolean>;
  getSpotifyToken: () => Promise<string>;
  setSpotifyToken: (token: string) => Promise<boolean>;
  loadHistory: () => Promise<Conversation[]>;
  saveHistory: (list: Conversation[]) => Promise<void>;
  captureScreen: () => Promise<Attachment>;
  chat: (req: {
    requestId?: string;
    messages: Array<{ role: 'user' | 'assistant'; content: string }>;
    attachments?: Attachment[];
    apiKey: string;
    model: string;
    language?: Language;
    persona?: string;
  }) => Promise<ChatResponse>;
  onChatChunk: (cb: (payload: { requestId?: string; delta: string }) => void) => () => void;
  onChatTool: (cb: (payload: { requestId?: string; toolLog: ToolLog }) => void) => () => void;
  transcribe: (req: { audio: string; apiKey: string; model: string }) => Promise<string>;
  tts: (req: { text: string; apiKey: string; language?: Language; voiceName?: string }) => Promise<{ mimeType: string; data: string }>;
  onVoiceTrigger: (cb: () => void) => () => void;
}

declare global {
  interface Window {
    filly?: FillyAPI;
  }
}
