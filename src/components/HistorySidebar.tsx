import { useMemo, useState } from 'react';
import { MessageSquare, Plus, Search, Trash2, X } from 'lucide-react';
import type { Conversation } from '../vite-env';

interface HistorySidebarProps {
  open: boolean;
  onClose: () => void;
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNewChat: () => void;
  onDelete: (id: string) => void;
}

export function HistorySidebar(p: HistorySidebarProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return p.conversations;
    return p.conversations.filter(
      (c) => c.title.toLowerCase().includes(q) || c.messages.some((m) => m.content.toLowerCase().includes(q))
    );
  }, [p.conversations, query]);

  if (!p.open) return null;

  return (
    <aside className="no-drag flex h-full w-64 shrink-0 flex-col border-r border-line bg-panel">
      <div className="flex items-center justify-between border-b border-line px-3 py-2.5">
        <span className="text-xs font-medium tracking-wider text-muted">HISTORY</span>
        <div className="flex items-center gap-1">
          <button onClick={p.onNewChat} title="New chat" aria-label="New chat" className="icon-btn h-7 w-7">
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button onClick={p.onClose} title="Close history" aria-label="Close history" className="icon-btn h-7 w-7">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="p-2">
        <label className="flex items-center gap-2 rounded-xl border border-line bg-ink px-2.5 py-1.5 text-xs text-muted focus-within:border-accent/60">
          <Search className="h-3.5 w-3.5 shrink-0" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search chats..."
            className="w-full bg-transparent text-white outline-none placeholder:text-muted"
          />
        </label>
      </div>

      <div className="min-h-0 flex-1 space-y-1 overflow-y-auto px-2 pb-2">
        {filtered.length === 0 ? (
          <p className="px-2 py-6 text-center text-xs text-muted">No conversations yet</p>
        ) : (
          filtered.map((c) => {
            const active = c.id === p.activeId;
            return (
              <div
                key={c.id}
                onClick={() => p.onSelect(c.id)}
                className={`group flex cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-xs transition ${
                  active ? 'bg-white/[0.08] text-white' : 'text-muted hover:bg-white/[0.04] hover:text-slate-200'
                }`}
              >
                <MessageSquare className="h-3.5 w-3.5 shrink-0 text-accent/70" />
                <span className="min-w-0 flex-1 truncate">{c.title}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    p.onDelete(c.id);
                  }}
                  title="Delete chat"
                  aria-label="Delete chat"
                  className="hidden shrink-0 rounded p-0.5 text-muted hover:text-red-300 group-hover:block"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
