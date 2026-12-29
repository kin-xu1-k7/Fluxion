import React, { useMemo, useState } from 'react';
import { Check, Copy } from 'lucide-react';

function renderJsonHighlighted(code) {
  const tokens = [];
  const regex =
    /("(?:\\.|[^"\\])*")\s*:|("(?:\\.|[^"\\])*")|\b(true|false|null)\b|(-?\d+(?:\.\d+)?)/g;
  let lastIndex = 0;
  let match;
  let key = 0;

  while ((match = regex.exec(code)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(
        <span key={key++}>{code.slice(lastIndex, match.index)}</span>
      );
    }
    if (match[1]) {
      tokens.push(
        <span key={key++} className="text-[#ffb36b]">
          {match[1]}
        </span>
      );
      tokens.push(<span key={key++}>:</span>);
    } else if (match[2]) {
      tokens.push(
        <span key={key++} className="text-[#9be6bd]">
          {match[2]}
        </span>
      );
    } else if (match[3]) {
      tokens.push(
        <span key={key++} className="text-[#ff8a3d]">
          {match[3]}
        </span>
      );
    } else if (match[4]) {
      tokens.push(
        <span key={key++} className="text-[#ffd27a]">
          {match[4]}
        </span>
      );
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < code.length) {
    tokens.push(<span key={key++}>{code.slice(lastIndex)}</span>);
  }
  return tokens;
}

export function CodeBlock({ code, language = 'json', label }) {
  const [copied, setCopied] = useState(false);

  const rendered = useMemo(() => {
    if (language === 'json') return renderJsonHighlighted(code);
    return code;
  }, [code, language]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = code;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    }
  };

  return (
    <div className="border border-[var(--line)] bg-[#0c0b0a] overflow-hidden">
      <div className="flex items-center justify-between gap-4 px-4 py-2 border-b border-[var(--line-subtle)] bg-[#141210]">
        <span className="text-[11px] uppercase tracking-[0.08em] text-[var(--muted)]">
          {label || language}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.06em] text-[var(--dim)] hover:text-[var(--accent)] transition-colors whitespace-nowrap"
          aria-label={`Copy ${label || language}`}
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-[var(--ok)]" />
              <span className="text-[var(--ok)]">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-4 text-[12px] leading-[1.6] overflow-x-auto text-[var(--text)] tabular-nums">
        <code>{rendered}</code>
      </pre>
    </div>
  );
}
