import { useEffect, useRef, useState, type DragEvent } from 'react';
import { ArrowUp, Camera, Mic, Paperclip, Square, Terminal, X } from 'lucide-react';
import { HudHeader } from './components/HudHeader';
import { HistorySidebar } from './components/HistorySidebar';
import { Markdown } from './components/Markdown';
import { SettingsModal } from './components/SettingsModal';
import { bytesToBase64, toWavBase64 } from './audio';
import { formatToolLabel, TRANSLATIONS, type Language } from './i18n';
import type { Attachment, Conversation, Message, SystemInfo } from './vite-env';

const errorText = (err: unknown) =>
  (err instanceof Error ? err.message : String(err)).replace(/^Error invoking remote method '[^']+': (\w*Error: )?/, '');

const makeTitle = (text: string) => {
  const clean = text.trim().replace(/\s+/g, ' ');
  return clean.length > 36 ? `${clean.slice(0, 36)}…` : clean || 'New chat';
};

async function readFileAsAttachment(file: File): Promise<Attachment> {
  return {
    name: file.name,
    mimeType: file.type || 'application/octet-stream',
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
  const [spotifyToken, setSpotifyToken] = useState('');
  const [model, setModel] = useState('gemini-3.8-flash');
  const [shortcut, setShortcut] = useState('CommandOrControl+Space');
  const [shortcutError, setShortcutError] = useState('');
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [language, setLanguage] = useState<Language>('en');
  const [voiceName, setVoiceName] = useState('');
  const [speechRate, setSpeechRate] = useState(1.0);
  const [persona, setPersona] = useState('');
  const hydratedRef = useRef(false);
  const t = TRANSLATIONS[language];

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const activeRequestIdRef = useRef<string | null>(null);
  const silenceTimerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const manualStopRef = useRef(false);
  const sendMessageRef = useRef<((overrideText?: string) => Promise<void>) | null>(null);
  const toggleRecordingRef = useRef<(() => Promise<void>) | null>(null);

  const busy = loading || transcribing;

  // Hydrate encrypted API key, settings & conversation history
  useEffect(() => {
    const init = async () => {
      if (!window.filly) {
        hydratedRef.current = true;
        return;
      }
      const [key, spToken, settings, history] = await Promise.all([
        window.filly.getApiKey(),
        window.filly.getSpotifyToken(),
        window.filly.getSettings(),
        window.filly.loadHistory(),
      ]);
      setSpotifyToken(spToken);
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
      setLanguage(settings.language || 'en');
      setVoiceName(settings.voiceName || '');
      setSpeechRate(typeof settings.speechRate === 'number' ? settings.speechRate : 1.0);
      setPersona(settings.persona || '');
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
    window.filly.setSpotifyToken(spotifyToken);
  }, [spotifyToken]);

  useEffect(() => {
    if (!hydratedRef.current || !window.filly) return;
    window.filly.saveSettings({ model, voiceEnabled, language, voiceName, speechRate, persona });
    if (!voiceEnabled) window.speechSynthesis?.cancel();
  }, [model, voiceEnabled, language, voiceName, speechRate, persona]);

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

  const pickVoice = (lang: Language): SpeechSynthesisVoice | null => {
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return null;

    const prefixes: Record<Language, string> = { en: 'en', id: 'id', ja: 'ja' };
    const prefix = prefixes[lang];
    const matching = voices.filter((v) => v.lang.toLowerCase().startsWith(prefix));
    if (!matching.length) return null;

    const score = (v: SpeechSynthesisVoice) => {
      const name = v.name.toLowerCase();
      let s = 0;
      if (!name.includes('microsoft')) s += 100; // Prefer non-Microsoft voice packs when available
      if (name.includes('google')) s += 50;
      if (name.includes('natural') || name.includes('neural') || name.includes('premium') || name.includes('enhanced')) s += 30;
      if (name.includes('online')) s += 10;
      return s;
    };

    return matching.sort((a, b) => score(b) - score(a))[0];
  };

  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const speakTokenRef = useRef(0);
  const ttsQueueRef = useRef<string[]>([]);
  const ttsPlayingRef = useRef(false);

  const stopSpeaking = () => {
    speakTokenRef.current += 1;
    ttsQueueRef.current = [];
    ttsPlayingRef.current = false;
    window.speechSynthesis?.cancel();
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      audioPlayerRef.current = null;
    }
  };

  const cleanForSpeech = (text: string) =>
    text.replace(/[`*_#>-]+/g, ' ').replace(/\s+/g, ' ').trim();

  const drainTtsQueue = async (token: number) => {
    if (ttsPlayingRef.current) return;
    ttsPlayingRef.current = true;
    try {
      while (ttsQueueRef.current.length > 0) {
        if (speakTokenRef.current !== token) return;
        const sentence = ttsQueueRef.current.shift()!;
        if (!sentence) continue;

        if (window.filly?.tts && apiKey.trim()) {
          try {
            const current = await window.filly.tts({ text: sentence, apiKey, language, voiceName: voiceName || undefined });
            if (speakTokenRef.current !== token) return;
            await new Promise<void>((resolve, reject) => {
              const audio = new Audio(`data:${current.mimeType};base64,${current.data}`);
              audio.playbackRate = speechRate;
              audioPlayerRef.current = audio;
              audio.onended = () => {
                if (audioPlayerRef.current === audio) audioPlayerRef.current = null;
                resolve();
              };
              audio.onerror = () => {
                if (audioPlayerRef.current === audio) audioPlayerRef.current = null;
                reject(new Error('Audio playback failed'));
              };
              audio.play().catch(reject);
            });
            continue;
          } catch {
            if (speakTokenRef.current !== token) return;
            // Fall through to local speechSynthesis on error.
          }
        }

        if (!('speechSynthesis' in window) || speakTokenRef.current !== token) return;
        await new Promise<void>((resolve) => {
          const utterance = new SpeechSynthesisUtterance(sentence);
          const localeMap: Record<Language, string> = { en: 'en-US', id: 'id-ID', ja: 'ja-JP' };
          utterance.lang = localeMap[language];
          const voice = pickVoice(language);
          if (voice) utterance.voice = voice;
          utterance.rate = speechRate;
          utterance.onend = () => resolve();
          utterance.onerror = () => resolve();
          window.speechSynthesis.speak(utterance);
        });
      }
    } finally {
      if (speakTokenRef.current === token) ttsPlayingRef.current = false;
    }
  };

  const enqueueSpeech = (text: string, token: number) => {
    if (!voiceEnabled || speakTokenRef.current !== token) return;
    const clean = cleanForSpeech(text);
    if (!clean) return;
    ttsQueueRef.current.push(clean);
    void drainTtsQueue(token);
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

    // Failed exchanges stay on screen but are not replayed to the model.
    const history = messages.filter((m, i) => !m.error && !messages[i + 1]?.error);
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
    if (overrideText === undefined) setInput('');
    setAttachments([]);
    setLoading(true);

    let streamedText = '';
    let speechBuffer = '';
    stopSpeaking();
    const speechToken = speakTokenRef.current;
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
        speechBuffer += delta;
        // Immediately enqueue complete sentences as they stream in.
        const match = /^(.*?[.!?。！？])(?:\s+|$)/s.exec(speechBuffer);
        if (match) {
          enqueueSpeech(match[1], speechToken);
          speechBuffer = speechBuffer.slice(match[0].length);
        }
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
        language,
        persona,
      });
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (activeRequestIdRef.current !== requestId) return;
      const nextMessages: Message[] = [...withUser, { role: 'assistant', content: res.reply, toolLogs: res.toolLogs }];
      setMessages(nextMessages);
      persistConversation(convId, nextMessages);
      // Speak any trailing text that didn't end with sentence punctuation.
      if (speechBuffer.trim()) {
        enqueueSpeech(speechBuffer, speechToken);
      } else if (!streamedText) {
        enqueueSpeech(res.reply, speechToken);
      }
    } catch (err) {
      if (activeRequestIdRef.current === requestId) {
        addError(err);
      }
    } finally {
      if (rafId !== null) cancelAnimationFrame(rafId);
      unsubChunk?.();
      unsubTool?.();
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
    const loaded = await Promise.all(Array.from(files).slice(0, 5).map(readFileAsAttachment));
    setAttachments((prev) => [...prev, ...loaded]);
  };

  const handleDrop = async (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    await handleFiles(e.dataTransfer.files);
  };

  const handleStop = () => {
    activeRequestIdRef.current = null;
    setLoading(false);
    stopSpeaking();
  };

  const handleNewChat = () => {
    activeRequestIdRef.current = null;
    setLoading(false);
    setActiveId(null);
    setMessages([]);
    setAttachments([]);
    window.speechSynthesis?.cancel();
  };

  const handleSelectConversation = (id: string) => {
    const found = conversations.find((c) => c.id === id);
    if (!found) return;
    activeRequestIdRef.current = null;
    setLoading(false);
    setActiveId(found.id);
    setMessages(found.messages);
    setAttachments([]);
    window.speechSynthesis?.cancel();
  };

  const handleDeleteConversation = (id: string) => {
    setConversations((prev) => {
      const next = prev.filter((c) => c.id !== id);
      window.filly?.saveHistory(next);
      return next;
    });
    if (activeId === id) handleNewChat();
  };

  const handleCloseSettings = async () => {
    setSettingsOpen(false);
    if (!window.filly) return;
    const res = await window.filly.saveSettings({ shortcut });
    setShortcut(res.settings.shortcut);
    setShortcutError(res.shortcutOk ? '' : t.shortcutError);
  };

  sendMessageRef.current = sendMessage;

  const stopSilenceMonitor = () => {
    if (silenceTimerRef.current !== null) {
      window.clearInterval(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
  };

  const isHesitation = (text: string) =>
    /\b(u+h+|u+m+|h+m+|e+r+m*|a+h+|e+h+)[.,…!?\s]*$/i.test(text.trim());

  const startRecording = async (accumulated = '', silenceLimitMs = 1500, isContinuation = false) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      manualStopRef.current = false;

      // Monitor microphone volume to auto-stop after silence.
      const audioCtx = new AudioContext();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      audioCtxRef.current = audioCtx;

      let hasSpoken = false;
      let silenceStart: number | null = isContinuation ? Date.now() : null;
      const speechThreshold = 0.025;

      silenceTimerRef.current = window.setInterval(() => {
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / data.length);
        if (rms > speechThreshold) {
          hasSpoken = true;
          silenceStart = null;
        } else if (hasSpoken || isContinuation) {
          if (silenceStart === null) silenceStart = Date.now();
          else if (Date.now() - silenceStart >= silenceLimitMs) {
            stopSilenceMonitor();
            if (recorder.state === 'recording') recorder.stop();
          }
        }
      }, 100);

      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = async () => {
        stopSilenceMonitor();
        stream.getTracks().forEach((t) => t.stop());
        recorderRef.current = null;
        setListening(false);

        if (manualStopRef.current && !hasSpoken && !accumulated) return;

        setTranscribing(true);
        try {
          if (!window.filly) throw new Error('Run Filly as a desktop app to use voice.');
          const blob = new Blob(chunks, { type: recorder.mimeType });
          const heard = hasSpoken ? (await window.filly.transcribe({ audio: await toWavBase64(blob), apiKey, model })).trim() : '';
          const combined = [accumulated, heard].filter(Boolean).join(' ').trim();

          if (!combined) return;

          // If the user trailed off with "uhhh" / "hmmm", wait 3 seconds by listening again once.
          if (!manualStopRef.current && !isContinuation && isHesitation(combined)) {
            setInput(combined);
            setTranscribing(false);
            await startRecording(combined, 3000, true);
            return;
          }

          setInput('');
          setTranscribing(false);
          await sendMessageRef.current?.(combined);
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
      stopSilenceMonitor();
      addError(err);
    }
  };

  const toggleRecording = async () => {
    if (recorderRef.current) {
      manualStopRef.current = true;
      stopSilenceMonitor();
      recorderRef.current.stop();
      return;
    }
    await startRecording(input.trim(), 1500, false);
  };
  toggleRecordingRef.current = toggleRecording;

  useEffect(() => {
    if (!window.filly?.onVoiceTrigger) return;
    return window.filly.onVoiceTrigger(() => {
      void toggleRecordingRef.current?.();
    });
  }, []);

  const composerHint = listening ? t.listeningHint : transcribing ? t.transcribingHint : t.askPlaceholder;

  return (
    <div
      className="ambient flex h-dvh w-full flex-col overflow-hidden"
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={(e) => { if (e.currentTarget === e.target) setDragging(false); }}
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
                  <h2 className="text-2xl font-light tracking-tight text-white sm:text-3xl">{t.howCanIHelp}</h2>
                  {!apiKey && (
                    <button onClick={() => setSettingsOpen(true)} className="mt-3 text-sm text-accent underline-offset-4 hover:underline">
                      {t.addApiKey}
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  {t.suggestions.map((s) => (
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
                          <Terminal className="h-3 w-3" /> {formatToolLabel(log.name, log.args, language)}
                        </summary>
                        <pre className="mt-2 max-h-40 select-text overflow-auto whitespace-pre-wrap break-all rounded-lg border border-line p-3">
                          {JSON.stringify(log.args)}{'\n'}{log.result}
                        </pre>
                      </details>
                    ))}
                  </div>
                ))}
                {loading && <div className="scan" role="status" aria-label={t.thinking} />}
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
              <button type="button" onClick={() => fileInputRef.current?.click()} disabled={busy} aria-label={t.attachFile} title={t.attachFile} className="icon-btn h-10 w-10">
                <Paperclip className="h-4 w-4" />
              </button>
              <button type="button" onClick={handleCaptureScreen} disabled={busy} aria-label={t.captureScreenshot} title={t.captureScreenshot} className="icon-btn h-10 w-10">
                <Camera className="h-4 w-4" />
              </button>
              <button type="button" onClick={toggleRecording} disabled={busy} aria-label={listening ? t.stopRecording : t.voiceInput} className={`icon-btn h-10 w-10 ${listening ? 'animate-pulse !bg-red-500/20 !text-red-300' : ''}`}>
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
              {loading ? (
                <button type="button" onClick={handleStop} aria-label={t.stopGenerating} title={t.stopGenerating} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-500/20 text-red-300 transition hover:bg-red-500/30">
                  <Square className="h-4 w-4" />
                </button>
              ) : (
                <button type="submit" disabled={busy || (!input.trim() && attachments.length === 0)} aria-label={t.send} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-ink transition disabled:bg-white/10 disabled:text-muted">
                  <ArrowUp className="h-4 w-4" />
                </button>
              )}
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
        language={language}
        setLanguage={setLanguage}
        voiceName={voiceName}
        setVoiceName={setVoiceName}
        speechRate={speechRate}
        setSpeechRate={setSpeechRate}
        persona={persona}
        setPersona={setPersona}
        spotifyToken={spotifyToken}
        setSpotifyToken={setSpotifyToken}
      />
    </div>
  );
}
