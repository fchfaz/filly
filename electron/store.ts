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

export interface AppSettings {
  shortcut: string;
  model: string;
  voiceEnabled: boolean;
}

const DEFAULT_SETTINGS: AppSettings = {
  shortcut: 'CommandOrControl+Space',
  model: 'gemini-3.8-flash',
  voiceEnabled: true,
};

const dataDir = () => app.getPath('userData');
const conversationsFile = () => path.join(dataDir(), 'conversations.json');
const settingsFile = () => path.join(dataDir(), 'settings.json');
const apiKeyFile = () => path.join(dataDir(), 'api-key.enc');

async function readJson<T>(filePath: string, fallback: T): Promise<T> {
  try {
    return JSON.parse(await fs.readFile(filePath, 'utf-8')) as T;
  } catch (err) {
    // Keep a corrupt file around instead of silently overwriting it on the next save.
    if (err instanceof SyntaxError) await fs.copyFile(filePath, `${filePath}.bak`).catch(() => {});
    return fallback;
  }
}

// Saves arrive in bursts (every keystroke in Settings) and share one tmp file, so run them in order.
let queue: Promise<unknown> = Promise.resolve();
function serialize<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task);
  queue = run.catch(() => {});
  return run;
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
  await serialize(() => writeJson(conversationsFile(), list));
}

export async function loadSettings(): Promise<AppSettings> {
  const saved = await readJson<Partial<AppSettings>>(settingsFile(), {});
  return { ...DEFAULT_SETTINGS, ...saved };
}

export function saveSettings(settings: Partial<AppSettings>): Promise<AppSettings> {
  return serialize(async () => {
    const next = { ...(await loadSettings()), ...settings };
    await writeJson(settingsFile(), next);
    return next;
  });
}

/** Saves the API key encrypted with the OS keychain when available. */
export function saveApiKey(apiKey: string): Promise<boolean> {
  return serialize(() => writeApiKey(apiKey));
}

async function writeApiKey(apiKey: string): Promise<boolean> {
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
