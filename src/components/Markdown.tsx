import { memo, useState, type ReactNode } from 'react';
import { Check, Copy } from 'lucide-react';

function CodeBlock({ lang, code }: { lang: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="my-2 overflow-hidden rounded-xl border border-line bg-ink">
      <div className="flex items-center justify-between border-b border-line px-3 py-1.5 text-[11px] text-muted">
        <span className="font-mono">{lang || 'code'}</span>
        <button
          type="button"
          onClick={onCopy}
          className="flex items-center gap-1 text-muted transition hover:text-accent"
          aria-label="Copy code"
        >
          {copied ? <Check className="h-3 w-3 text-accent" /> : <Copy className="h-3 w-3" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="select-text overflow-x-auto p-3 font-mono text-xs leading-6 text-slate-200">
        <code>{code}</code>
      </pre>
    </div>
  );
}

const INLINE_PATTERN = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^)]+\)|https?:\/\/[^\s<>)]*[^\s<>).,;:!?'"*`])/g;
const LINK_PATTERN = /^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/;
const CODE_BLOCK_PATTERN = /(```[^\n`]*\n[\s\S]*?```)/g;
const HEADING_PATTERN = /^(#{1,3})\s+(.*)$/;
const LIST_PATTERN = /^[-*]\s+(.*)$/;

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  INLINE_PATTERN.lastIndex = 0;
  let last = 0;
  let match: RegExpExecArray | null;
  let i = 0;

  while ((match = INLINE_PATTERN.exec(text)) !== null) {
    if (match.index > last) {
      nodes.push(text.slice(last, match.index));
    }
    const token = match[0];
    if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code key={`${keyPrefix}-${i++}`} className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[12px] text-accent">
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={`${keyPrefix}-${i++}`} className="font-semibold text-white">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('[')) {
      const m = LINK_PATTERN.exec(token);
      if (m) {
        nodes.push(
          <a
            key={`${keyPrefix}-${i++}`}
            href={m[2]}
            target="_blank"
            rel="noreferrer"
            className="text-accent underline underline-offset-2 hover:text-white"
          >
            {m[1]}
          </a>
        );
      } else {
        nodes.push(token);
      }
    } else {
      nodes.push(
        <a
          key={`${keyPrefix}-${i++}`}
          href={token}
          target="_blank"
          rel="noreferrer"
          className="text-accent underline underline-offset-2 hover:text-white"
        >
          {token}
        </a>
      );
    }
    last = match.index + token.length;
  }

  if (last < text.length) {
    nodes.push(text.slice(last));
  }
  return nodes;
}

export const Markdown = memo(function Markdown({ content }: { content: string }) {
  const parts = content.split(CODE_BLOCK_PATTERN);

  return (
    <div className="space-y-2 text-sm leading-7">
      {parts.map((part, idx) => {
        if (part.startsWith('```') && part.endsWith('```')) {
          const nl = part.indexOf('\n');
          const lang = nl > 3 ? part.slice(3, nl).trim() : '';
          const code = (nl >= 0 ? part.slice(nl + 1, -3) : part.slice(3, -3)).replace(/\n$/, '');
          return <CodeBlock key={idx} lang={lang} code={code} />;
        }

        const lines = part.split('\n');
        return (
          <div key={idx} className="space-y-1">
            {lines.map((line, li) => {
              const key = `${idx}-${li}`;
              if (!line.trim()) return <div key={key} className="h-1" />;
              const hMatch = HEADING_PATTERN.exec(line);
              if (hMatch) {
                return (
                  <p key={key} className="pt-1 font-semibold text-white">
                    {renderInline(hMatch[2], key)}
                  </p>
                );
              }
              const listMatch = LIST_PATTERN.exec(line);
              if (listMatch) {
                return (
                  <div key={key} className="flex gap-2 pl-2">
                    <span className="text-accent">•</span>
                    <span>{renderInline(listMatch[1], key)}</span>
                  </div>
                );
              }
              return <p key={key}>{renderInline(line, key)}</p>;
            })}
          </div>
        );
      })}
    </div>
  );
});
