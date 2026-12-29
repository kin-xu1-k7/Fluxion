import React from 'react';
import { motion } from 'framer-motion';
import { OVERVIEW_CAPABILITIES } from '../utils/constants.js';

export function OverviewSection() {
  return (
    <section
      id="overview"
      className="relative bg-[var(--bg)] border-t border-[var(--line-subtle)] py-24 md:py-32 px-[var(--pad)]"
    >
      <div className="max-w-[1280px] mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 border-b border-[var(--line)]">
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--accent)] mb-3">
              Technical Overview
            </p>
            <h2
              className="text-3xl md:text-5xl font-bold tracking-[-0.04em] leading-[1.02] uppercase"
              data-scroll-scramble="0.025"
            >
              Built for predictable traffic control
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-b border-[var(--line-subtle)]">
          {OVERVIEW_CAPABILITIES.map((item, idx) => (
            <motion.article
              key={item.index}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{
                duration: 0.45,
                delay: idx * 0.05,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="py-8 md:px-6 border-b lg:border-b border-[var(--line-subtle)] md:[&:nth-child(2n)]:border-l lg:[&:nth-child(2n)]:border-l-0 lg:[&:nth-child(3n+2)]:border-l lg:[&:nth-child(3n+3)]:border-l"
            >
              <div className="flex items-baseline justify-between gap-4 mb-4">
                <span className="text-[12px] text-[var(--accent)] tabular-nums">
                  {item.index}
                </span>
              </div>
              <h3 className="text-lg font-bold tracking-[-0.02em] text-[var(--text)] mb-3">
                {item.title}
              </h3>
              <p className="text-[13.5px] leading-[1.6] text-[var(--dim)]">
                {item.description}
              </p>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
