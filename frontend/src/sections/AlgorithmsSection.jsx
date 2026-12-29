import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Play, RotateCcw, FastForward } from 'lucide-react';

const SLIDING_LIMIT = 4;
const SLIDING_WINDOW = 10; // simulated seconds

function SlidingWindowCard() {
  const [nowSec, setNowSec] = useState(10);
  const [events, setEvents] = useState([
    { id: 1, t: 3, allowed: true },
    { id: 2, t: 6, allowed: true },
    { id: 3, t: 9, allowed: true },
  ]);

  const activeCount = events.filter((e) => e.allowed && nowSec - e.t < SLIDING_WINDOW).length;

  const sendSimRequest = () => {
    const allowed = activeCount < SLIDING_LIMIT;
    setEvents((prev) => [
      ...prev.slice(-11),
      { id: Date.now() + Math.random(), t: nowSec, allowed },
    ]);
  };

  const advanceTime = () => {
    setNowSec((t) => t + 3);
  };

  const reset = () => {
    setNowSec(10);
    setEvents([
      { id: 1, t: 3, allowed: true },
      { id: 2, t: 6, allowed: true },
      { id: 3, t: 9, allowed: true },
    ]);
  };

  const windowStart = nowSec - SLIDING_WINDOW;

  return (
    <article className="border border-[var(--line)] bg-[var(--bg)] p-6 md:p-8 flex flex-col justify-between">
      <div>
        <div className="flex items-baseline justify-between gap-4 mb-4">
          <span className="text-[11px] uppercase tracking-[0.12em] text-[var(--accent)]">
            Algorithm 01 · Concept Model
          </span>
        </div>

        <h3 className="text-2xl font-bold tracking-[-0.03em] text-[var(--text)] mb-3">
          Sliding Window
        </h3>

        <p className="text-[13.5px] leading-[1.6] text-[var(--dim)] mb-6">
          Tracks request timestamps within a rolling interval and removes expired entries
          before evaluating incoming requests.
        </p>

        {/* Interactive timeline diagram */}
        <div className="border border-[var(--line-subtle)] bg-[#141210] p-4 mb-6">
          <div className="flex items-center justify-between text-[11px] text-[var(--muted)] mb-3 tabular-nums">
            <span>Window: [{Math.max(0, windowStart)}s – {nowSec}s]</span>
            <span className={activeCount >= SLIDING_LIMIT ? 'text-[var(--warn)] font-bold' : 'text-[var(--ok)]'}>
              Active: {activeCount} / {SLIDING_LIMIT}
            </span>
          </div>

          <div className="relative h-16 border-b border-[var(--line)] flex items-end overflow-hidden">
            <div className="absolute inset-0 bg-[var(--accent)]/5 border-x border-[var(--accent)]/35 pointer-events-none" />
            {events.map((ev) => {
              const age = nowSec - ev.t;
              const expired = age >= SLIDING_WINDOW;
              const pct = ((ev.t - windowStart) / SLIDING_WINDOW) * 100;
              if (pct < -15 || pct > 102) return null;

              return (
                <motion.div
                  key={ev.id}
                  initial={{ scaleY: 0, opacity: 0 }}
                  animate={{
                    scaleY: 1,
                    opacity: expired ? 0.22 : 1,
                    left: `${Math.max(2, Math.min(96, pct))}%`,
                  }}
                  transition={{ duration: 0.22 }}
                  title={`t=${ev.t}s (${ev.allowed ? 'allowed' : 'rejected'})`}
                  className={`absolute bottom-0 w-2.5 -translate-x-1/2 origin-bottom ${
                    ev.allowed ? (expired ? 'h-5 bg-[var(--muted)]' : 'h-11 bg-[var(--ok)]') : 'h-7 bg-[var(--warn)]'
                  }`}
                />
              );
            })}
          </div>
          <p className="mt-2.5 text-[11px] text-[var(--muted)]">
            Green bars count in the active window. Orange bars were rejected (429). Faded bars expired.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={sendSimRequest}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[var(--accent)] text-[#101010] text-[11px] font-bold uppercase tracking-[0.06em] hover:opacity-90 transition-opacity"
        >
          <Play className="w-3.5 h-3.5" />
          <span>Simulate Request</span>
        </button>
        <button
          type="button"
          onClick={advanceTime}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[var(--line)] text-[11px] uppercase tracking-[0.06em] text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors"
        >
          <FastForward className="w-3.5 h-3.5" />
          <span>+3s</span>
        </button>
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-1.5 px-3 py-2 border border-[var(--line-subtle)] text-[11px] uppercase tracking-[0.06em] text-[var(--muted)] hover:text-[var(--text)] transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
      </div>
    </article>
  );
}

const BUCKET_CAPACITY = 4;

function TokenBucketCard() {
  const [tokens, setTokens] = useState(3);
  const [refillRate, setRefillRate] = useState(1.0);
  const [lastNote, setLastNote] = useState('Ready — 1 token consumed per allowed request.');

  const sendSimRequest = () => {
    if (tokens >= 1) {
      setTokens((t) => Math.max(0, +(t - 1).toFixed(2)));
      setLastNote('Allowed (200) — consumed 1 token.');
    } else {
      setLastNote(
        refillRate > 0
          ? 'Rejected (429) — wait for token refill.'
          : 'Rejected (429) — zero refill rate preserves empty bucket.'
      );
    }
  };

  const advanceSecond = () => {
    setTokens((t) => {
      const next = Math.min(BUCKET_CAPACITY, +(t + refillRate).toFixed(2));
      setLastNote(
        refillRate > 0
          ? `Advanced +1s — refilled up to ${next} / ${BUCKET_CAPACITY} tokens.`
          : 'Advanced +1s — refillRate is 0, bucket stays depleted.'
      );
      return next;
    });
  };

  const reset = () => {
    setTokens(BUCKET_CAPACITY);
    setLastNote('Bucket reset to full capacity.');
  };

  return (
    <article className="border border-[var(--line)] bg-[var(--bg)] p-6 md:p-8 flex flex-col justify-between">
      <div>
        <div className="flex items-baseline justify-between gap-4 mb-4">
          <span className="text-[11px] uppercase tracking-[0.12em] text-[var(--accent)]">
            Algorithm 02 · Concept Model
          </span>
        </div>

        <h3 className="text-2xl font-bold tracking-[-0.03em] text-[var(--text)] mb-3">
          Token Bucket
        </h3>

        <p className="text-[13.5px] leading-[1.6] text-[var(--dim)] mb-6">
          Allows controlled bursts up to capacity and replenishes tokens at a configurable
          rate.
        </p>

        {/* Interactive bucket slots */}
        <div className="border border-[var(--line-subtle)] bg-[#141210] p-4 mb-6">
          <div className="flex items-center justify-between text-[11px] text-[var(--muted)] mb-3 tabular-nums">
            <span>Tokens: {tokens.toFixed(1)} / {BUCKET_CAPACITY}</span>
            <button
              type="button"
              onClick={() => setRefillRate((r) => (r === 0 ? 1.0 : 0))}
              className="text-[var(--accent)] hover:underline"
            >
              Toggle refillRate: {refillRate === 0 ? '0 (locked)' : '1.0 /s'}
            </button>
          </div>

          <div className="grid grid-cols-4 gap-2 h-16 items-end">
            {[0, 1, 2, 3].map((slot) => {
              const fill = Math.max(0, Math.min(1, tokens - slot));
              return (
                <div
                  key={slot}
                  className="relative h-full border border-[var(--line)] bg-[#0c0b0a] overflow-hidden"
                >
                  <motion.div
                    initial={false}
                    animate={{ scaleY: fill }}
                    transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute inset-0 origin-bottom bg-[var(--accent)]"
                  />
                  <span className="relative z-10 h-full w-full grid place-items-center text-[11px] font-bold mix-blend-difference text-white tabular-nums">
                    T{slot + 1}
                  </span>
                </div>
              );
            })}
          </div>
          <p className="mt-2.5 text-[11px] text-[var(--muted)]">{lastNote}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={sendSimRequest}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[var(--accent)] text-[#101010] text-[11px] font-bold uppercase tracking-[0.06em] hover:opacity-90 transition-opacity"
        >
          <Play className="w-3.5 h-3.5" />
          <span>Consume Token</span>
        </button>
        <button
          type="button"
          onClick={advanceSecond}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[var(--line)] text-[11px] uppercase tracking-[0.06em] text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors"
        >
          <FastForward className="w-3.5 h-3.5" />
          <span>+1s Refill</span>
        </button>
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-1.5 px-3 py-2 border border-[var(--line-subtle)] text-[11px] uppercase tracking-[0.06em] text-[var(--muted)] hover:text-[var(--text)] transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
      </div>
    </article>
  );
}

export function AlgorithmsSection() {
  return (
    <section
      id="algorithms"
      className="relative bg-[var(--bg)] border-t border-[var(--line-subtle)] py-24 md:py-32 px-[var(--pad)]"
    >
      <div className="max-w-[1280px] mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 border-b border-[var(--line)]">
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--accent)] mb-3">
              Rate-Limiting Algorithms
            </p>
            <h2
              className="text-3xl md:text-5xl font-bold tracking-[-0.04em] leading-[1.02] uppercase"
              data-scroll-scramble="0.025"
            >
              Two strategies, one interface
            </h2>
          </div>
          <p className="max-w-md text-[13.5px] leading-[1.6] text-[var(--dim)]">
            Explore how Sliding Window and Token Bucket control incoming request traffic.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-10">
          <SlidingWindowCard />
          <TokenBucketCard />
        </div>
      </div>
    </section>
  );
}
