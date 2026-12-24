import { useEffect } from 'react';
import { X } from 'lucide-react';
import { LANGUAGE_OPTIONS, TRANSLATIONS, type Language } from '../i18n';

const VOICE_OPTIONS = ['Kore', 'Puck', 'Aoede', 'Zephyr', 'Charon', 'Fenrir', 'Leda', 'Orus'];

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  apiKey: string;
  setApiKey: (v: string) => void;
  model: string;
  setModel: (v: string) => void;
  shortcut: string;
  setShortcut: (v: string) => void;
  shortcutError?: string;
  voiceEnabled: boolean;
  setVoiceEnabled: (v: boolean) => void;
  language: Language;
  setLanguage: (v: Language) => void;
  voiceName: string;
  setVoiceName: (v: string) => void;
  speechRate: number;
  setSpeechRate: (v: number) => void;
  persona: string;
  setPersona: (v: string) => void;
  spotifyToken: string;
  setSpotifyToken: (v: string) => void;
}

const field = 'w-full rounded-xl border border-line bg-ink px-3 py-2.5 text-sm text-white outline-none focus:border-accent';

export function SettingsModal(p: SettingsModalProps) {
  const { open, onClose } = p;
  const t = TRANSLATIONS[p.language];
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="no-drag fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form
        role="dialog"
        aria-modal="true"
        aria-label={t.settings}
        onSubmit={(e) => { e.preventDefault(); onClose(); }}
        className="rise max-h-full w-full max-w-md space-y-5 overflow-y-auto rounded-t-3xl border border-line bg-panel p-5 sm:rounded-3xl sm:p-6"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-medium text-white">{t.settings}</h2>
          <button type="button" onClick={onClose} aria-label={t.closeSettings} className="icon-btn"><X /></button>
        </div>

        <label className="block space-y-2 text-xs text-muted">
          <span>{t.apiKeyLabel}</span>
          <input type="password" autoFocus autoComplete="off" value={p.apiKey} onChange={(e) => p.setApiKey(e.target.value)} placeholder={t.apiKeyPlaceholder} className={field} />
          <span className="block">{t.apiKeyHelp}</span>
        </label>

        <label className="block space-y-2 text-xs text-muted">
          <span>{t.spotifyTokenLabel}</span>
          <input type="password" autoComplete="off" value={p.spotifyToken} onChange={(e) => p.setSpotifyToken(e.target.value)} placeholder={t.spotifyTokenPlaceholder} className={field} />
          <span className="block">{t.spotifyTokenHelp}</span>
        </label>

        <label className="block space-y-2 text-xs text-muted">
          <span>{t.shortcutLabel}</span>
          <input value={p.shortcut} onChange={(e) => p.setShortcut(e.target.value)} placeholder="CommandOrControl+Space" className={field} />
          {p.shortcutError && <span className="block text-red-300">{p.shortcutError}</span>}
        </label>

        <label className="block space-y-2 text-xs text-muted">
          <span>{t.languageLabel}</span>
          <select value={p.language} onChange={(e) => p.setLanguage(e.target.value as Language)} className={field}>
            {LANGUAGE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
        </label>

        <label className="block space-y-2 text-xs text-muted">
          <span>{t.modelLabel}</span>
          <input list="models" value={p.model} onChange={(e) => p.setModel(e.target.value)} placeholder="gemini-3.8-flash" className={field} />
          <datalist id="models">
            <option value="gemini-3.8-flash" />
            <option value="gemini-3.6-flash" />
            <option value="gemini-3.5-flash-lite" />
            <option value="gemini-2.5-flash" />
            <option value="gemini-2.5-flash-lite" />
            <option value="gemini-2.5-pro" />
            <option value="gemini-2.0-flash" />
            <option value="gemini-2.0-flash-lite" />
          </datalist>
        </label>

        <label className="flex cursor-pointer items-center justify-between text-sm text-slate-200">
          {t.spokenReplies}
          <input type="checkbox" checked={p.voiceEnabled} onChange={(e) => p.setVoiceEnabled(e.target.checked)} className="h-4 w-4 accent-accent" />
        </label>

        {p.voiceEnabled && (
          <div className="space-y-4">
            <label className="block space-y-2 text-xs text-muted">
              <span>{t.voiceLabel}</span>
              <select value={p.voiceName} onChange={(e) => p.setVoiceName(e.target.value)} className={field}>
                <option value="">{t.voiceAuto}</option>
                {VOICE_OPTIONS.map((v) => (
                  <option key={v} value={v}>{v}</option>
                ))}
              </select>
            </label>

            <label className="block space-y-2 text-xs text-muted">
              <span className="flex justify-between">
                <span>{t.speechRateLabel}</span>
                <span className="font-mono text-slate-200">{p.speechRate.toFixed(2)}x</span>
              </span>
              <input
                type="range"
                min={0.75}
                max={1.5}
                step={0.05}
                value={p.speechRate}
                onChange={(e) => p.setSpeechRate(Number(e.target.value))}
                className="w-full accent-accent"
              />
            </label>
          </div>
        )}

        <label className="block space-y-2 text-xs text-muted">
          <span>{t.personaLabel}</span>
          <textarea
            rows={2}
            value={p.persona}
            onChange={(e) => p.setPersona(e.target.value)}
            placeholder={t.personaPlaceholder}
            className={`${field} resize-none`}
          />
        </label>

        <button type="submit" className="w-full rounded-full bg-accent py-2.5 text-sm font-medium text-ink">{t.done}</button>
      </form>
    </div>
  );
}
