import { useEffect, useRef, useState, type DragEvent } from 'react';
import { ArrowUp, Camera, Mic, Paperclip, Square, Terminal, X } from 'lucide-react';
import { HudHeader } from './components/HudHeader';
import { HistorySidebar } from './components/HistorySidebar';
import { Markdown } from './components/Markdown';
import { SettingsModal } from './components/SettingsModal';
import { bytesToBase64, toWavBase64 } from './audio';
import type { Attachment, Conversation, Message, SystemInfo } from './vite-env';

const SUGGESTIONS = ['Check system status', 'List my home directory', 'Open GitHub in browser'];

const errorText = (err: unknown) =>
  (err instanceof Error ? err.message : String(err)).replace(/^Error invoking remote method '[^']+': (\w*Error: )?/, '');

const makeTitle = (text: string) => {
  const clean = text.trim().replace(/\s+/g, ' ');
  return clean.length > 36 ? `${clean.slice(0, 36)}…` : clean || 'New chat';
};

const TEXT_FILE =
  /\.(txt|md|markdown|json|jsonl|ya?ml|toml|ini|env|log|csv|tsv|xml|html?|css|scss|[cm]?[jt]sx?|py|rb|go|rs|java|kt|swift|c|h|cpp|hpp|cs|php|sh|bat|ps1|sql)$/i;

// Gemini rejects unknown types, and browsers leave many source files untyped (or call .ts a video).
const mimeTypeOf = (file: File) =>
  TEXT_FILE.test(file.name) ? 'text/plain' : file.type || 'application/octet-stream';

const MAX_FILE_BYTES = 14 * 1024 * 1024; // base64 adds a third; inline requests are capped at 20 MB

async function readFileAsAttachment(file: File): Promise<Attachment> {
  if (file.size > MAX_FILE_BYTES) throw new Error(`${file.name} is too large (max 14 MB).`);
  return {
    name: file.name,
    mimeType: mimeTypeOf(file),
    data: bytesToBase64(await file.arrayBuffer()),
  };
}

export default function App() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [sysInfo, setSysInfo] = useState<SystemInfo | null>(null);

  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState('gemini-3.8-flash');
  const [shortcut, setShortcut] = useState('CommandOrControl+Space');
  const [shortcutError, setShortcutError] = useState('');
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const hydratedRef = useRef(false);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const activeRequestIdRef = useRef<string | null>(null);
  // conversation id -> request still waiting for a reply, so leaving a chat does not lose it
  const pendingRef = useRef(new Map<string, string>());
  const activeIdRef = useRef(activeId);
  activeIdRef.current = activeId;
  const startingRecorderRef = useRef(false);

  const busy = loading || transcribing;

  // Hydrate encrypted API key, settings & conversation history
  useEffect(() => {
    const init = async () => {
      if (!window.filly) {
        hydratedRef.current = true;
        return;
      }
      const [key, settings, history] = await Promise.all([
        window.filly.getApiKey(),
        window.filly.getSettings(),
        window.filly.loadHistory(),
      ]);
      // Migrate legacy localStorage key if present
      const legacyKey = localStorage.getItem('filly_gemini_key');
      if (!key && legacyKey) {
        await window.filly.setApiKey(legacyKey);
        localStorage.removeItem('filly_gemini_key');
        setApiKey(legacyKey);
      } else {
        setApiKey(key);
      }
      setModel(settings.model);
      setShortcut(settings.shortcut);
      setVoiceEnabled(settings.voiceEnabled);
      setConversations(history);
      hydratedRef.current = true;
    };
    init();
  }, []);

  useEffect(() => {
    if (!hydratedRef.current || !window.filly) return;
    window.filly.setApiKey(apiKey);
  }, [apiKey]);

  useEffect(() => {
    if (!hydratedRef.current || !window.filly) return;
    window.filly.saveSettings({ model, voiceEnabled });
    if (!voiceEnabled) window.speechSynthesis?.cancel();
  }, [model, voiceEnabled]);

  useEffect(() => {
    if (messages.length) bottomRef.current?.scrollIntoView({ behavior: loading ? 'auto' : 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
  }, [input]);

  useEffect(() => {
    const fetchInfo = async () => {
      if (window.filly) setSysInfo(await window.filly.getSystemInfo());
    };
    fetchInfo();
    const id = setInterval(fetchInfo, 10000);
    return () => clearInterval(id);
  }, []);

  const persistConversation = async (id: string, nextMessages: Message[]) => {
    const firstUser = nextMessages.find((m) => m.role === 'user')?.content ?? 'New chat';
    setConversations((prev) => {
      const existing = prev.find((c) => c.id === id);
      const updated: Conversation = {
        id,
        title: existing?.title || makeTitle(firstUser),
        messages: nextMessages,
        updatedAt: Date.now(),
      };
      const next = [updated, ...prev.filter((c) => c.id !== id)];
      window.filly?.saveHistory(next);
      return next;
    });
  };

  const speak = (text: string) => {
    if (!voiceEnabled || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
  };

  const addError = (err: unknown) =>
    setMessages((prev) => [...prev, { role: 'assistant', content: errorText(err), error: true }]);

  const sendMessage = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if ((!text && attachments.length === 0) || loading) return;
    const content = text || `Analyze ${attachments.map((a) => a.name).join(', ')}`;
    const currentAttachments = [...attachments];
    const convId = activeId ?? `c-${Date.now()}`;
    if (!activeId) setActiveId(convId);
    activeIdRef.current = convId;

    // Failed exchanges stay on screen but are not replayed to the model. An error that follows a
    // reply (mic, screenshot) must not drop that reply.
    const history = messages.filter((m, i) => !m.error && !(m.role === 'user' && messages[i + 1]?.error));
    const userMsg: Message = {
      role: 'user',
      content,
      attachments: currentAttachments.length
        ? currentAttachments.map(({ name, mimeType }) => ({ name, mimeType }))
        : undefined,
    };
    const withUser = [...messages, userMsg];
    const requestId = `r-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    activeRequestIdRef.current = requestId;
    setMessages(withUser);
    pendingRef.current.set(convId, requestId);
    persistConversation(convId, withUser);
    if (overrideText === undefined) setInput('');
    setAttachments([]);
    setLoading(true);

    let streamedText = '';
    const streamedTools: NonNullable<Message['toolLogs']> = [];
    let rafId: number | null = null;
    let unsubChunk: (() => void) | undefined;
    let unsubTool: (() => void) | undefined;

    try {
      if (!window.filly) throw new Error('Run Filly as a desktop app (bun run dev) to chat.');
      const flushStream = () => {
        rafId = null;
        if (activeRequestIdRef.current !== requestId) return;
        setMessages([
          ...withUser,
          { role: 'assistant', content: streamedText, toolLogs: streamedTools.length ? [...streamedTools] : undefined },
        ]);
      };
      const scheduleStreamRender = () => {
        if (rafId === null) rafId = requestAnimationFrame(flushStream);
      };
      unsubChunk = window.filly.onChatChunk(({ requestId: id, delta }) => {
        if (id && id !== requestId) return;
        streamedText += delta;
        scheduleStreamRender();
      });
      unsubTool = window.filly.onChatTool(({ requestId: id, toolLog }) => {
        if (id && id !== requestId) return;
        streamedTools.push(toolLog);
        scheduleStreamRender();
      });
      const res = await window.filly.chat({
        requestId,
        messages: [...history.map(({ role, content: c }) => ({ role, content: c })), { role: 'user', content }],
        attachments: currentAttachments.length ? currentAttachments : undefined,
        apiKey,
        model,
      });
      if (rafId !== null) cancelAnimationFrame(rafId);
      // Skip if the conversation was deleted meanwhile.
      if (pendingRef.current.get(convId) !== requestId) return;
      const nextMessages: Message[] = [...withUser, { role: 'assistant', content: res.reply, toolLogs: res.toolLogs }];
      persistConversation(convId, nextMessages);
      if (activeIdRef.current === convId) {
        setMessages(nextMessages);
        speak(res.reply);
      }
    } catch (err) {
      if (pendingRef.current.get(convId) !== requestId) return;
      const failed: Message[] = [...withUser, { role: 'assistant', content: errorText(err), error: true }];
      persistConversation(convId, failed);
      if (activeIdRef.current === convId) setMessages(failed);
    } finally {
      if (rafId !== null) cancelAnimationFrame(rafId);
      unsubChunk?.();
      unsubTool?.();
      if (pendingRef.current.get(convId) === requestId) pendingRef.current.delete(convId);
      if (activeRequestIdRef.current === requestId) {
        activeRequestIdRef.current = null;
        setLoading(false);
      }
    }
  };

  const handleCaptureScreen = async () => {
    if (!window.filly || busy) return;
    try {
      const shot = await window.filly.captureScreen();
      setAttachments((prev) => [...prev, shot]);
      inputRef.current?.focus();
    } catch (err) {
      addError(err);
    }
  };

  const handleFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    try {
      const loaded = await Promise.all(Array.from(files).slice(0, 5).map(readFileAsAttachment));
      setAttachments((prev) => [...prev, ...loaded]);
    } catch (err) {
      addError(err);
    }
  };

  const handleDrop = async (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    await handleFiles(e.dataTransfer.files);
  };

  const handleNewChat = () => {
    activeRequestIdRef.current = null;
    activeIdRef.current = null;
    setLoading(false);
    setActiveId(null);
    setMessages([]);
    setAttachments([]);
    window.speechSynthesis?.cancel();
  };

  const handleSelectConversation = (id: string) => {
    const found = conversations.find((c) => c.id === id);
    if (!found) return;
    const pending = pendingRef.current.get(found.id) ?? null;
    activeRequestIdRef.current = pending;
    activeIdRef.current = found.id;
    setLoading(pending !== null);
    setActiveId(found.id);
    setMessages(found.messages);
    setAttachments([]);
    window.speechSynthesis?.cancel();
  };

  const handleDeleteConversation = (id: string) => {
    pendingRef.current.delete(id);
    setConversations((prev) => {
      const next = prev.filter((c) => c.id !== id);
      window.filly?.saveHistory(next);
      return next;
    });
    if (activeId === id) handleNewChat();
  };

  const handleCloseSettings = async () => {
    if (!window.filly) return setSettingsOpen(false);
    const res = await window.filly.saveSettings({ shortcut });
    setShortcut(res.settings.shortcut);
    setShortcutError(res.shortcutOk ? '' : 'Could not register that shortcut.');
    // Stay open once so the error is visible; closing again always works.
    if (res.shortcutOk || shortcutError) setSettingsOpen(false);
  };

  const toggleRecording = async () => {
    if (recorderRef.current) return recorderRef.current.stop();
    if (startingRecorderRef.current) return;
    startingRecorderRef.current = true;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        recorderRef.current = null;
        setListening(false);
        setTranscribing(true);
        try {
          if (!window.filly) throw new Error('Run Filly as a desktop app to use voice.');
          const audio = await toWavBase64(new Blob(chunks, { type: recorder.mimeType }));
          const heard = await window.filly.transcribe({ audio, apiKey, model });
          // Placed in the box for review, so a misheard command is never run by itself.
          if (heard) setInput((prev) => (prev ? `${prev} ${heard}` : heard));
          inputRef.current?.focus();
        } catch (err) {
          addError(err);
        } finally {
          setTranscribing(false);
        }
      };
      recorderRef.current = recorder;
      recorder.start();
      setListening(true);
    } catch (err) {
      addError(err);
    } finally {
      startingRecorderRef.current = false;
    }
  };

  const composerHint = listening ? 'Listening… tap to stop' : transcribing ? 'Transcribing…' : 'Ask Filly';

  return (
    <div
      className="ambient flex h-dvh w-full flex-col overflow-hidden"
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false); }}
      onDrop={handleDrop}
    >
      <HudHeader
        sysInfo={sysInfo}
        voiceEnabled={voiceEnabled}
        setVoiceEnabled={setVoiceEnabled}
        pinned={pinned}
        onTogglePin={async () => { if (window.filly) setPinned(await window.filly.toggleAlwaysOnTop()); }}
        onToggleHistory={() => setHistoryOpen((v) => !v)}
        historyOpen={historyOpen}
        onNewChat={handleNewChat}
        canReset={messages.length > 0 && !busy}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <HistorySidebar
          open={historyOpen}
          onClose={() => setHistoryOpen(false)}
          conversations={conversations}
          activeId={activeId}
          onSelect={handleSelectConversation}
          onNewChat={handleNewChat}
          onDelete={handleDeleteConversation}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <main className={`min-h-0 flex-1 overflow-y-auto px-4 sm:px-6 ${dragging ? 'ring-2 ring-inset ring-accent/60' : ''}`}>
            {messages.length === 0 ? (
              <div className="mx-auto flex min-h-full max-w-2xl flex-col items-center justify-center gap-5 py-4 text-center sm:gap-8">
                <div className={`orb ${busy || listening ? 'orb-active' : ''}`} aria-hidden />
                <div>
                  <h2 className="text-2xl font-light tracking-tight text-white sm:text-3xl">How can I help?</h2>
                  {!apiKey && (
                    <button onClick={() => setSettingsOpen(true)} className="mt-3 text-sm text-accent underline-offset-4 hover:underline">
                      Add your Gemini API key to start
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  {SUGGESTIONS.map((s) => (
                    <button key={s} onClick={() => sendMessage(s)} disabled={busy} className="rounded-full border border-line px-4 py-2 text-xs text-muted transition hover:border-accent/50 hover:text-white">
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mx-auto max-w-2xl space-y-6 py-6" aria-live="polite">
                {messages.map((msg, idx) => (
                  <div key={idx} className={`rise flex flex-col gap-2 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                    {msg.attachments?.length ? (
                      <div className="flex flex-wrap gap-1.5">
                        {msg.attachments.map((att, ai) => (
                          <span key={ai} className="rounded-full border border-line bg-panel px-2.5 py-0.5 font-mono text-[10px] text-muted">
                            {att.name}
                          </span>
                        ))}
                      </div>
                    ) : null}
                    {msg.role === 'user' ? (
                      <p className="max-w-[92%] select-text whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-white/[0.07] px-4 py-2 text-sm leading-7 text-white sm:max-w-[85%]">
                        {msg.content}
                      </p>
                    ) : (
                      <div className={`max-w-[92%] select-text break-words border-l pl-4 sm:max-w-[85%] ${msg.error ? 'border-red-400 text-red-300' : 'border-accent/60 text-slate-200'}`}>
                        {msg.error ? (
                          <p className="whitespace-pre-wrap text-sm leading-7">{msg.content}</p>
                        ) : (
                          <Markdown content={msg.content} />
                        )}
                      </div>
                    )}
                    {msg.toolLogs?.map((log, i) => (
                      <details key={i} className="w-full pl-4 font-mono text-[11px] text-muted">
                        <summary className="flex cursor-pointer items-center gap-2 hover:text-accent">
                          <Terminal className="h-3 w-3" /> {log.name}
                        </summary>
                        <pre className="mt-2 max-h-40 select-text overflow-auto whitespace-pre-wrap break-all rounded-lg border border-line p-3">
                          {JSON.stringify(log.args)}{'\n'}{log.result}
                        </pre>
                      </details>
                    ))}
                  </div>
                ))}
                {loading && <div className="scan" role="status" aria-label="Filly is thinking" />}
                <div ref={bottomRef} />
              </div>
            )}
          </main>

          <footer className="px-3 pb-3 sm:px-6 sm:pb-5">
            {attachments.length > 0 && (
              <div className="mx-auto mb-2 flex max-w-2xl flex-wrap gap-1.5">
                {attachments.map((att, i) => (
                  <span key={i} className="flex items-center gap-1 rounded-full border border-line bg-panel px-2.5 py-1 font-mono text-[11px] text-slate-200">
                    {att.name}
                    <button
                      type="button"
                      onClick={() => setAttachments((prev) => prev.filter((_, idx) => idx !== i))}
                      aria-label={`Remove ${att.name}`}
                      className="text-muted hover:text-red-300"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
            <form
              onSubmit={(e) => { e.preventDefault(); sendMessage(); }}
              className="mx-auto flex max-w-2xl items-end gap-1 rounded-3xl border border-line bg-panel p-1.5 transition focus-within:border-accent/60"
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={(e) => { handleFiles(e.target.files); e.target.value = ''; }}
              />
              <button type="button" onClick={() => fileInputRef.current?.click()} disabled={busy} aria-label="Attach file" title="Attach file" className="icon-btn h-10 w-10">
                <Paperclip className="h-4 w-4" />
              </button>
              <button type="button" onClick={handleCaptureScreen} disabled={busy} aria-label="Capture screenshot" title="Capture screenshot" className="icon-btn h-10 w-10">
                <Camera className="h-4 w-4" />
              </button>
              <button type="button" onClick={toggleRecording} disabled={busy && !listening} aria-label={listening ? 'Stop recording' : 'Voice input'} className={`icon-btn h-10 w-10 ${listening ? 'animate-pulse !bg-red-500/20 !text-red-300' : ''}`}>
                {listening ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
              <textarea
                ref={inputRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  // isComposing: Enter must confirm Japanese IME input, not send it.
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                aria-label="Message"
                placeholder={composerHint}
                className="min-w-0 flex-1 resize-none bg-transparent px-2 py-2.5 text-sm leading-5 text-white placeholder:text-muted focus:outline-none"
              />
              <button type="submit" disabled={busy || (!input.trim() && attachments.length === 0)} aria-label="Send" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-ink transition disabled:bg-white/10 disabled:text-muted">
                <ArrowUp className="h-4 w-4" />
              </button>
            </form>
          </footer>
        </div>
      </div>

      <SettingsModal
        open={settingsOpen}
        onClose={handleCloseSettings}
        apiKey={apiKey}
        setApiKey={setApiKey}
        model={model}
        setModel={setModel}
        shortcut={shortcut}
        setShortcut={setShortcut}
        shortcutError={shortcutError}
        voiceEnabled={voiceEnabled}
        setVoiceEnabled={setVoiceEnabled}
      />
    </div>
  );
}
