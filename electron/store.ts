import { app, safeStorage } from 'electron';
import fs from 'fs/promises';
import path from 'path';

export interface StoredMessage {
  role: 'user' | 'assistant';
  content: string;
  toolLogs?: Array<{ name: string; args: Record<string, unknown>; result: string }>;
  error?: boolean;
  attachments?: Array<{ name: string; mimeType: string }>;
}

export interface Conversation {
  id: string;
  title: string;
  messages: StoredMessage[];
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

const DEFAULT_SETTINGS: AppSettings = {
  shortcut: 'CommandOrControl+Space',
  model: 'gemini-3.8-flash',
  voiceEnabled: true,
  language: 'en',
  voiceName: '',
  speechRate: 1.0,
  persona: '',
};

const dataDir = () => app.getPath('userData');
const conversationsFile = () => path.join(dataDir(), 'conversations.json');
const settingsFile = () => path.join(dataDir(), 'settings.json');
const apiKeyFile = () => path.join(dataDir(), 'api-key.enc');
const spotifyTokenFile = () => path.join(dataDir(), 'spotify-token.enc');

async function readJson<T>(filePath: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await fs.readFile(filePath, 'utf-8')) as T;
  } catch {
    return fallback;
  }
}

async function writeJson(filePath: string, data: unknown): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(data), 'utf-8');
  await fs.rename(tmpPath, filePath);
}

export async function loadConversations(): Promise<Conversation[]> {
  const list = await readJson<Conversation[]>(conversationsFile(), []);
  return Array.isArray(list) ? list.sort((a, b) => b.updatedAt - a.updatedAt) : [];
}

export async function saveConversations(list: Conversation[]): Promise<void> {
  await writeJson(conversationsFile(), list);
}

export async function loadSettings(): Promise<AppSettings> {
  const saved = await readJson<Partial<AppSettings>>(settingsFile(), {});
  return { ...DEFAULT_SETTINGS, ...saved };
}

export async function saveSettings(settings: Partial<AppSettings>): Promise<AppSettings> {
  const next = { ...(await loadSettings()), ...settings };
  await writeJson(settingsFile(), next);
  return next;
}

/** Saves the API key encrypted with the OS keychain when available. */
export async function saveApiKey(apiKey: string): Promise<boolean> {
  const trimmed = apiKey.trim();
  await fs.mkdir(dataDir(), { recursive: true });
  if (!trimmed) {
    await fs.rm(apiKeyFile(), { force: true });
    return true;
  }
  if (safeStorage.isEncryptionAvailable()) {
    const encrypted = safeStorage.encryptString(trimmed);
    await fs.writeFile(apiKeyFile(), encrypted);
    return true;
  }
  await fs.writeFile(apiKeyFile(), Buffer.from(trimmed, 'utf-8'));
  return false;
}

export async function loadApiKey(): Promise<string> {
  try {
    const buf = await fs.readFile(apiKeyFile());
    if (safeStorage.isEncryptionAvailable()) {
      return safeStorage.decryptString(buf);
    }
    return buf.toString('utf-8');
  } catch {
    return '';
  }
}

export async function saveSpotifyToken(token: string): Promise<boolean> {
  const trimmed = token.trim();
  await fs.mkdir(dataDir(), { recursive: true });
  if (!trimmed) {
    await fs.rm(spotifyTokenFile(), { force: true });
    return true;
  }
  if (safeStorage.isEncryptionAvailable()) {
    await fs.writeFile(spotifyTokenFile(), safeStorage.encryptString(trimmed));
    return true;
  }
  await fs.writeFile(spotifyTokenFile(), Buffer.from(trimmed, 'utf-8'));
  return false;
}

export async function loadSpotifyToken(): Promise<string> {
  try {
    const buf = await fs.readFile(spotifyTokenFile());
    if (safeStorage.isEncryptionAvailable()) {
      return safeStorage.decryptString(buf);
    }
    return buf.toString('utf-8');
  } catch {
    return '';
  }
}
