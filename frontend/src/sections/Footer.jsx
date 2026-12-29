import React from 'react';
import { Github } from 'lucide-react';
import { GITHUB_URL } from '../utils/constants.js';

export function Footer({ onNavigate, onGoHome }) {
  const link = (target) => (e) => {
    e.preventDefault();
    if (target === '#top') onGoHome?.();
    else onNavigate?.(target);
  };

  return (
    <footer className="bg-[var(--bg)] border-t border-[var(--line)] pt-14 pb-28 px-[var(--pad)]">
      <div className="max-w-[1280px] mx-auto flex flex-col md:flex-row justify-between gap-10">
        <div className="space-y-3 max-w-sm">
          <a
            href="#top"
            onClick={link('#top')}
            className="text-2xl font-bold tracking-[-0.045em] text-[var(--text)] uppercase"
          >
            FLUXION
          </a>
          <p className="text-[13px] leading-[1.6] text-[var(--dim)]">
            Redis-backed distributed rate limiting with Sliding Window and Token Bucket
            strategies. Engineering the flow of requests.
          </p>
        </div>

        <div className="flex flex-wrap gap-12 text-[12.5px]">
          <nav className="flex flex-col gap-2.5" aria-label="Footer navigation">
            <span className="text-[11px] uppercase tracking-[0.1em] text-[var(--muted)] mb-1">
              Sections
            </span>
            <a href="#overview" onClick={link('#overview')} className="text-[var(--dim)] hover:text-[var(--accent)] transition-colors">
              Overview
            </a>
            <a href="#playground" onClick={link('#playground')} className="text-[var(--dim)] hover:text-[var(--accent)] transition-colors">
              Playground
            </a>
            <a href="#algorithms" onClick={link('#algorithms')} className="text-[var(--dim)] hover:text-[var(--accent)] transition-colors">
              Algorithms
            </a>
          </nav>

          <div className="flex flex-col gap-2.5">
            <span className="text-[11px] uppercase tracking-[0.1em] text-[var(--muted)] mb-1">
              Source
            </span>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 text-[var(--dim)] hover:text-[var(--accent)] transition-colors"
            >
              <Github className="w-4 h-4" />
              <span>GitHub Repository</span>
            </a>
          </div>
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto mt-12 pt-6 border-t border-[var(--line-subtle)] flex flex-col sm:flex-row justify-between gap-2 text-[11.5px] text-[var(--muted)]">
        <span>MIT License · FLUXION</span>
      </div>
    </footer>
  );
}
