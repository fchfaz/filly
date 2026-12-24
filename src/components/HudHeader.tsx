import { Minus, PanelLeft, Pin, Plus, Settings, Volume2, VolumeX, X, ChevronDown } from 'lucide-react';
import type { SystemInfo } from '../vite-env';

interface HudHeaderProps {
  sysInfo: SystemInfo | null;
  voiceEnabled: boolean;
  setVoiceEnabled: (v: boolean) => void;
  pinned: boolean;
  onTogglePin: () => void;
  onToggleHistory: () => void;
  historyOpen: boolean;
  onNewChat: () => void;
  canReset: boolean;
  onOpenSettings: () => void;
}

export function HudHeader(p: HudHeaderProps) {
  return (
    <header className="drag-region flex items-center justify-between gap-2 border-b border-line px-3 py-2 sm:px-4">
      <div className="no-drag flex min-w-0 items-center gap-2">
        <button onClick={p.onToggleHistory} title="History" aria-label="History" aria-pressed={p.historyOpen} className={`icon-btn ${p.historyOpen ? '!text-accent' : ''}`}>
          <PanelLeft />
        </button>
        <h1 className="drag-region text-sm font-medium tracking-[0.35em] text-white">FILLY</h1>
        {p.sysInfo && (
          <span className="hidden truncate font-mono text-[11px] text-muted md:block">
            {p.sysInfo.hostname} / RAM {p.sysInfo.memoryUsagePercent}%
          </span>
        )}
      </div>
      <div className="no-drag flex shrink-0 items-center">
        <button onClick={p.onNewChat} disabled={!p.canReset} title="New chat" aria-label="New chat" className="icon-btn"><Plus /></button>
        <button onClick={() => p.setVoiceEnabled(!p.voiceEnabled)} title="Spoken replies" aria-label="Spoken replies" aria-pressed={p.voiceEnabled} className="icon-btn">
          {p.voiceEnabled ? <Volume2 /> : <VolumeX />}
        </button>
        <button onClick={p.onTogglePin} title="Always on top" aria-label="Always on top" aria-pressed={p.pinned} className={`icon-btn ${p.pinned ? '!text-accent' : ''}`}><Pin /></button>
        <button onClick={p.onOpenSettings} title="Settings" aria-label="Settings" className="icon-btn"><Settings /></button>
        <span className="mx-1 h-4 w-px bg-line" />
        <button onClick={() => window.filly?.minimize()} title="Minimize" aria-label="Minimize" className="icon-btn"><Minus /></button>
        <button onClick={() => window.filly?.hide()} title="Hide (Ctrl+Space to restore)" aria-label="Hide" className="icon-btn"><ChevronDown /></button>
        <button onClick={() => window.filly?.close()} title="Close" aria-label="Close" className="icon-btn hover:!text-red-300"><X /></button>
      </div>
    </header>
  );
}
