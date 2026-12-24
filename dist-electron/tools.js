"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.fillyTools = void 0;
exports.getSystemInfo = getSystemInfo;
exports.executeTool = executeTool;
const electron_1 = require("electron");
const path_1 = __importDefault(require("path"));
const os_1 = __importDefault(require("os"));
const promises_1 = __importDefault(require("fs/promises"));
const child_process_1 = require("child_process");
const util_1 = require("util");
const store_1 = require("./store");
const execAsync = (0, util_1.promisify)(child_process_1.exec);
async function getSystemInfo() {
    const cpus = os_1.default.cpus();
    const totalMem = os_1.default.totalmem();
    const freeMem = os_1.default.freemem();
    const usedMem = totalMem - freeMem;
    return {
        hostname: os_1.default.hostname(),
        platform: `${os_1.default.type()} ${os_1.default.release()} (${os_1.default.arch()})`,
        cpuModel: cpus[0]?.model ?? 'Unknown',
        cpuCores: cpus.length,
        memoryUsedGB: +(usedMem / 1024 ** 3).toFixed(2),
        memoryTotalGB: +(totalMem / 1024 ** 3).toFixed(2),
        memoryUsagePercent: Math.round((usedMem / totalMem) * 100),
        uptimeMinutes: Math.round(os_1.default.uptime() / 60),
        homeDir: os_1.default.homedir(),
    };
}
exports.fillyTools = [
    {
        name: 'get_system_info',
        description: 'Get current system status including CPU, RAM usage, OS, and uptime.',
        parametersJsonSchema: { type: 'object', properties: {} },
    },
    {
        name: 'open_url',
        description: 'Open a website URL in the user default browser.',
        parametersJsonSchema: {
            type: 'object',
            properties: {
                url: { type: 'string', description: 'The full URL to open (e.g. https://google.com)' },
            },
            required: ['url'],
        },
    },
    {
        name: 'list_directory',
        description: 'List files and folders in a given directory path.',
        parametersJsonSchema: {
            type: 'object',
            properties: {
                dirPath: { type: 'string', description: 'Absolute path or ~ for home directory' },
            },
            required: ['dirPath'],
        },
    },
    {
        name: 'read_file',
        description: 'Read the contents of a text file (up to 8000 characters).',
        parametersJsonSchema: {
            type: 'object',
            properties: {
                filePath: { type: 'string', description: 'Absolute path to the file' },
            },
            required: ['filePath'],
        },
    },
    {
        name: 'run_shell_command',
        description: 'Execute a non-interactive shell command on the user machine.',
        parametersJsonSchema: {
            type: 'object',
            properties: {
                command: { type: 'string', description: 'The shell command to run' },
            },
            required: ['command'],
        },
    },
    {
        name: 'read_clipboard',
        description: 'Read the current text from the system clipboard.',
        parametersJsonSchema: { type: 'object', properties: {} },
    },
    {
        name: 'write_clipboard',
        description: 'Copy text to the system clipboard.',
        parametersJsonSchema: {
            type: 'object',
            properties: {
                text: { type: 'string', description: 'The text to copy to clipboard' },
            },
            required: ['text'],
        },
    },
    {
        name: 'search_files',
        description: 'Search for files by name (case-insensitive substring) inside a directory.',
        parametersJsonSchema: {
            type: 'object',
            properties: {
                dirPath: { type: 'string', description: 'Directory to search (default ~)' },
                query: { type: 'string', description: 'Filename substring to match' },
            },
            required: ['query'],
        },
    },
    {
        name: 'open_app',
        description: 'Open an app by friendly name (e.g. "chrome", "vscode", "spotify", "notepad", "calculator", "discord", "explorer", "terminal", "settings") or open a local file/folder path. Always prefer this over run_shell_command when opening apps.',
        parametersJsonSchema: {
            type: 'object',
            properties: {
                target: {
                    type: 'string',
                    description: 'App name (e.g. "chrome", "spotify") or absolute/~ path to open',
                },
            },
            required: ['target'],
        },
    },
    {
        name: 'set_reminder',
        description: 'Show a desktop notification reminder after a delay in seconds.',
        parametersJsonSchema: {
            type: 'object',
            properties: {
                message: { type: 'string', description: 'Reminder message text' },
                seconds: { type: 'number', description: 'Delay in seconds (1 to 86400)' },
            },
            required: ['message', 'seconds'],
        },
    },
    {
        name: 'type_text',
        description: 'Type/paste spoken or dictated text into the currently active window (e.g. Notepad, Word, browser). Use this after opening Notepad when the user asks to write or dictate text down.',
        parametersJsonSchema: {
            type: 'object',
            properties: {
                text: { type: 'string', description: 'The exact text to type/paste into the active window' },
            },
            required: ['text'],
        },
    },
    {
        name: 'close_app',
        description: 'Close a running app by friendly name (e.g. "spotify", "vlc", "chrome", "notepad", "vscode", "discord"). No OS confirmation popup. Always prefer this over run_shell_command when closing apps.',
        parametersJsonSchema: {
            type: 'object',
            properties: {
                target: { type: 'string', description: 'App name or process name to close' },
            },
            required: ['target'],
        },
    },
    {
        name: 'play_spotify',
        description: 'Search and play a song on Spotify by title/artist (e.g. "Purple Rain by Prince"). Uses Spotify Web API when a token is configured in Settings, otherwise opens Spotify search.',
        parametersJsonSchema: {
            type: 'object',
            properties: {
                query: { type: 'string', description: 'Song title and/or artist name' },
            },
            required: ['query'],
        },
    },
    {
        name: 'media_control',
        description: 'Control system audio volume, media playback, or lock the screen.',
        parametersJsonSchema: {
            type: 'object',
            properties: {
                action: {
                    type: 'string',
                    enum: ['volume_up', 'volume_down', 'mute', 'play_pause', 'next_track', 'prev_track', 'lock_screen'],
                    description: 'Media or system control action to perform',
                },
            },
            required: ['action'],
        },
    },
];
async function searchFiles(rootDir, query, maxResults = 30, maxDepth = 4) {
    const lower = query.toLowerCase();
    const matches = [];
    const skip = new Set(['node_modules', '.git', '.cache', 'dist', 'dist-electron']);
    async function walk(dir, depth) {
        if (depth > maxDepth || matches.length >= maxResults)
            return;
        let entries;
        try {
            entries = await promises_1.default.readdir(dir, { withFileTypes: true });
        }
        catch {
            return;
        }
        for (const entry of entries) {
            if (matches.length >= maxResults)
                break;
            const full = path_1.default.join(dir, entry.name);
            if (entry.name.toLowerCase().includes(lower)) {
                matches.push(full);
            }
            if (entry.isDirectory() && !skip.has(entry.name)) {
                await walk(full, depth + 1);
            }
        }
    }
    await walk(rootDir, 0);
    return matches;
}
const expandHome = (p) => p === '~' || p.startsWith('~/') || p.startsWith('~\\') ? path_1.default.join(os_1.default.homedir(), p.slice(1)) : p;
/** The model must not touch files or the shell without an explicit yes from the user. */
async function approve(action, detail) {
    const options = {
        type: 'warning',
        buttons: ['Deny', 'Allow once'],
        defaultId: 0,
        cancelId: 0,
        message: `Filly wants to ${action}`,
        detail,
    };
    const win = electron_1.BrowserWindow.getAllWindows()[0];
    const { response } = win ? await electron_1.dialog.showMessageBox(win, options) : await electron_1.dialog.showMessageBox(options);
    if (response !== 1)
        throw new Error('The user denied this action.');
}
async function executeTool(name, args) {
    try {
        switch (name) {
            case 'get_system_info':
                return JSON.stringify(await getSystemInfo(), null, 2);
            case 'open_url': {
                const url = String(args.url || '');
                if (!/^https?:\/\//i.test(url))
                    throw new Error('Only http and https URLs can be opened.');
                await electron_1.shell.openExternal(url);
                return JSON.stringify({ opened: url });
            }
            case 'list_directory': {
                const dirPath = expandHome(String(args.dirPath || os_1.default.homedir()));
                const entries = await promises_1.default.readdir(dirPath, { withFileTypes: true });
                return JSON.stringify(entries.slice(0, 50).map((e) => ({
                    name: e.name,
                    type: e.isDirectory() ? 'dir' : 'file',
                })), null, 2);
            }
            case 'read_file': {
                const filePath = expandHome(String(args.filePath || '').trim());
                if (!filePath)
                    throw new Error('File path is required.');
                await approve('read a file and send its contents to Gemini', filePath);
                const content = await promises_1.default.readFile(filePath, 'utf-8');
                return content.slice(0, 8000);
            }
            case 'run_shell_command': {
                const command = String(args.command || '').trim();
                if (!command)
                    throw new Error('Command is required.');
                await approve('run a shell command', command);
                const { stdout, stderr } = await execAsync(command, { timeout: 15000 });
                return JSON.stringify({ stdout: stdout.trim(), stderr: stderr.trim() });
            }
            case 'read_clipboard': {
                await approve('read your clipboard and send it to Gemini', 'Current clipboard text');
                return electron_1.clipboard.readText().slice(0, 8000);
            }
            case 'write_clipboard': {
                const text = String(args.text ?? '');
                electron_1.clipboard.writeText(text);
                return JSON.stringify({ copied: true, length: text.length });
            }
            case 'search_files': {
                const dirPath = expandHome(String(args.dirPath || os_1.default.homedir()));
                const query = String(args.query || '').trim();
                if (!query)
                    throw new Error('Search query is required.');
                const results = await searchFiles(dirPath, query);
                return JSON.stringify({ count: results.length, results }, null, 2);
            }
            case 'open_app': {
                const rawTarget = String(args.target || '').trim();
                if (!rawTarget)
                    throw new Error('Target path or app name is required.');
                const target = expandHome(rawTarget);
                const looksLikePath = path_1.default.isAbsolute(target) || target.includes('/') || target.includes('\\');
                if (looksLikePath) {
                    const err = await electron_1.shell.openPath(target);
                    if (err)
                        throw new Error(err);
                    return JSON.stringify({ opened: target });
                }
                const aliases = {
                    chrome: 'chrome',
                    'google chrome': 'chrome',
                    edge: 'msedge',
                    'microsoft edge': 'msedge',
                    firefox: 'firefox',
                    vscode: 'code',
                    'vs code': 'code',
                    code: 'code',
                    notepad: 'notepad',
                    calculator: 'calc',
                    calc: 'calc',
                    explorer: 'explorer',
                    'file explorer': 'explorer',
                    terminal: 'wt',
                    cmd: 'cmd',
                    powershell: 'powershell',
                    settings: 'ms-settings:',
                    spotify: 'spotify:',
                    discord: 'discord:',
                    whatsapp: 'whatsapp:',
                };
                const key = rawTarget.toLowerCase();
                const launchTarget = aliases[key] ?? rawTarget;
                if (process.platform === 'win32') {
                    if (launchTarget.endsWith(':')) {
                        await electron_1.shell.openExternal(launchTarget);
                    }
                    else {
                        await execAsync(`start "" "${launchTarget.replace(/"/g, '')}"`);
                    }
                }
                else if (process.platform === 'darwin') {
                    await execAsync(`open -a "${launchTarget.replace(/"/g, '')}"`);
                }
                else {
                    await execAsync(`"${launchTarget.replace(/"/g, '')}"`);
                }
                return JSON.stringify({ opened: rawTarget, launchedAs: launchTarget });
            }
            case 'type_text': {
                const text = String(args.text ?? '');
                if (!text)
                    throw new Error('Text is required.');
                if (process.platform === 'win32') {
                    electron_1.clipboard.writeText(text);
                    await new Promise((r) => setTimeout(r, 800));
                    const script = "$ws = New-Object -ComObject WScript.Shell; [void]$ws.AppActivate('Notepad'); Start-Sleep -Milliseconds 150; $ws.SendKeys('^v')";
                    await execAsync(script, { shell: 'powershell.exe', timeout: 5000 });
                    return JSON.stringify({ typed: true, length: text.length });
                }
                throw new Error('type_text is currently supported on Windows.');
            }
            case 'close_app': {
                const rawTarget = String(args.target || '').trim();
                if (!rawTarget)
                    throw new Error('App name is required.');
                const processMap = {
                    chrome: 'chrome.exe',
                    'google chrome': 'chrome.exe',
                    edge: 'msedge.exe',
                    'microsoft edge': 'msedge.exe',
                    firefox: 'firefox.exe',
                    vscode: 'Code.exe',
                    'vs code': 'Code.exe',
                    code: 'Code.exe',
                    notepad: 'notepad.exe',
                    calculator: 'CalculatorApp.exe',
                    calc: 'CalculatorApp.exe',
                    spotify: 'Spotify.exe',
                    discord: 'Discord.exe',
                    vlc: 'vlc.exe',
                    whatsapp: 'WhatsApp.exe',
                    mpv: 'mpv.exe',
                    itunes: 'iTunes.exe',
                };
                const key = rawTarget.toLowerCase();
                const exe = processMap[key] ?? (rawTarget.endsWith('.exe') ? rawTarget : `${rawTarget}.exe`);
                if (process.platform === 'win32') {
                    await execAsync(`taskkill /IM "${exe.replace(/"/g, '')}" /F`);
                }
                else {
                    await execAsync(`pkill -i "${rawTarget.replace(/"/g, '')}"`);
                }
                return JSON.stringify({ closed: rawTarget, process: exe });
            }
            case 'play_spotify': {
                const query = String(args.query || '').trim();
                if (!query)
                    throw new Error('Song query is required.');
                const token = await (0, store_1.loadSpotifyToken)();
                if (!token) {
                    await electron_1.shell.openExternal(`spotify:search:${encodeURIComponent(query)}`);
                    return JSON.stringify({
                        opened: 'spotify_search',
                        query,
                        note: 'No Spotify token set in Settings. Opened search in Spotify app.',
                    });
                }
                const searchRes = await fetch(`https://api.spotify.com/v1/search?type=track&limit=1&q=${encodeURIComponent(query)}`, { headers: { Authorization: `Bearer ${token}` } });
                if (!searchRes.ok) {
                    throw new Error(`Spotify search failed (${searchRes.status}). Check your Spotify token in Settings.`);
                }
                const data = (await searchRes.json());
                const track = data.tracks?.items?.[0];
                if (!track)
                    throw new Error(`No Spotify track found for "${query}".`);
                const playRes = await fetch('https://api.spotify.com/v1/me/player/play', {
                    method: 'PUT',
                    headers: {
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ uris: [track.uri] }),
                });
                const artist = track.artists?.map((a) => a.name).join(', ') ?? '';
                if (playRes.status === 404) {
                    await electron_1.shell.openExternal(track.uri);
                    return JSON.stringify({
                        opened: track.uri,
                        track: track.name,
                        artist,
                        note: 'No active Spotify device found; opened track in Spotify app.',
                    });
                }
                if (!playRes.ok && playRes.status !== 204) {
                    throw new Error(`Spotify play failed (${playRes.status}).`);
                }
                return JSON.stringify({ playing: true, track: track.name, artist, uri: track.uri });
            }
            case 'media_control': {
                const action = String(args.action || '').trim();
                if (process.platform === 'win32') {
                    const keyCodes = {
                        mute: 173,
                        volume_down: 174,
                        volume_up: 175,
                        next_track: 176,
                        prev_track: 177,
                        play_pause: 179,
                    };
                    if (action === 'lock_screen') {
                        await execAsync('rundll32.exe user32.dll,LockWorkStation');
                        return JSON.stringify({ action, ok: true });
                    }
                    const code = keyCodes[action];
                    if (!code)
                        throw new Error(`Unsupported media_control action: ${action}`);
                    const repeats = action === 'volume_up' || action === 'volume_down' ? 5 : 1;
                    const send = `$ws = New-Object -ComObject WScript.Shell; 1..${repeats} | ForEach-Object { $ws.SendKeys([char]${code}) }`;
                    await execAsync(`powershell -NoProfile -Command "${send}"`);
                    return JSON.stringify({ action, ok: true });
                }
                throw new Error('media_control is currently supported on Windows.');
            }
            case 'set_reminder': {
                const message = String(args.message || '').trim();
                const seconds = Math.round(Number(args.seconds || 0));
                if (!message)
                    throw new Error('Reminder message is required.');
                if (!Number.isFinite(seconds) || seconds < 1 || seconds > 86400) {
                    throw new Error('Seconds must be between 1 and 86400.');
                }
                setTimeout(() => {
                    if (electron_1.Notification.isSupported()) {
                        new electron_1.Notification({ title: 'Filly Reminder', body: message }).show();
                    }
                }, seconds * 1000);
                return JSON.stringify({ scheduled: true, message, inSeconds: seconds });
            }
            default:
                return JSON.stringify({ error: `Unknown tool: ${name}` });
        }
    }
    catch (err) {
        return JSON.stringify({ error: err instanceof Error ? err.message : String(err) });
    }
}
