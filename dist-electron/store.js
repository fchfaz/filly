"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.loadConversations = loadConversations;
exports.saveConversations = saveConversations;
exports.loadSettings = loadSettings;
exports.saveSettings = saveSettings;
exports.saveApiKey = saveApiKey;
exports.loadApiKey = loadApiKey;
const electron_1 = require("electron");
const promises_1 = __importDefault(require("fs/promises"));
const path_1 = __importDefault(require("path"));
const DEFAULT_SETTINGS = {
    shortcut: 'CommandOrControl+Space',
    model: 'gemini-3.8-flash',
    voiceEnabled: true,
};
const dataDir = () => electron_1.app.getPath('userData');
const conversationsFile = () => path_1.default.join(dataDir(), 'conversations.json');
const settingsFile = () => path_1.default.join(dataDir(), 'settings.json');
const apiKeyFile = () => path_1.default.join(dataDir(), 'api-key.enc');
async function readJson(filePath, fallback) {
    try {
        return JSON.parse(await promises_1.default.readFile(filePath, 'utf-8'));
    }
    catch (err) {
        // Keep a corrupt file around instead of silently overwriting it on the next save.
        if (err instanceof SyntaxError)
            await promises_1.default.copyFile(filePath, `${filePath}.bak`).catch(() => { });
        return fallback;
    }
}
// Saves arrive in bursts (every keystroke in Settings) and share one tmp file, so run them in order.
let queue = Promise.resolve();
function serialize(task) {
    const run = queue.then(task);
    queue = run.catch(() => { });
    return run;
}
async function writeJson(filePath, data) {
    await promises_1.default.mkdir(path_1.default.dirname(filePath), { recursive: true });
    const tmpPath = `${filePath}.tmp`;
    await promises_1.default.writeFile(tmpPath, JSON.stringify(data), 'utf-8');
    await promises_1.default.rename(tmpPath, filePath);
}
async function loadConversations() {
    const list = await readJson(conversationsFile(), []);
    return Array.isArray(list) ? list.sort((a, b) => b.updatedAt - a.updatedAt) : [];
}
async function saveConversations(list) {
    await serialize(() => writeJson(conversationsFile(), list));
}
async function loadSettings() {
    const saved = await readJson(settingsFile(), {});
    return { ...DEFAULT_SETTINGS, ...saved };
}
function saveSettings(settings) {
    return serialize(async () => {
        const next = { ...(await loadSettings()), ...settings };
        await writeJson(settingsFile(), next);
        return next;
    });
}
/** Saves the API key encrypted with the OS keychain when available. */
function saveApiKey(apiKey) {
    return serialize(() => writeApiKey(apiKey));
}
async function writeApiKey(apiKey) {
    const trimmed = apiKey.trim();
    await promises_1.default.mkdir(dataDir(), { recursive: true });
    if (!trimmed) {
        await promises_1.default.rm(apiKeyFile(), { force: true });
        return true;
    }
    if (electron_1.safeStorage.isEncryptionAvailable()) {
        const encrypted = electron_1.safeStorage.encryptString(trimmed);
        await promises_1.default.writeFile(apiKeyFile(), encrypted);
        return true;
    }
    await promises_1.default.writeFile(apiKeyFile(), Buffer.from(trimmed, 'utf-8'));
    return false;
}
async function loadApiKey() {
    try {
        const buf = await promises_1.default.readFile(apiKeyFile());
        if (electron_1.safeStorage.isEncryptionAvailable()) {
            return electron_1.safeStorage.decryptString(buf);
        }
        return buf.toString('utf-8');
    }
    catch {
        return '';
    }
}
