import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
import { isReducedMotion } from '../utils/scramble.js';

gsap.registerPlugin(ScrambleTextPlugin);

const SEGMENTS = Array.from({ length: 25 }, (_, i) => i);

export function Loader({ onEnter }) {
  const screenRef = useRef(null);
  const visualRef = useRef(null);
  const pctRef = useRef(null);
  const wordRef = useRef(null);
  const barsRef = useRef([]);

  useEffect(() => {
    const reduced = isReducedMotion();
    const tl = gsap.timeline();

    tl.call(
      () => {
        gsap.to(visualRef.current, {
          opacity: 1,
          duration: 0.3,
          ease: 'power2.out',
        });
        gsap.to(wordRef.current, {
          duration: 0.55,
          delay: 0.75,
          scrambleText: { text: 'Booting rate limiter ...', speed: 1.0 },
        });
        gsap.to(pctRef.current, {
          delay: 0.15,
          textContent: 100,
          duration: 1.35,
          ease: 'power2.out',
          snap: { textContent: 1 },
        });
        gsap.set(barsRef.current.filter(Boolean), {
          opacity: 1,
          delay: 0.2,
          stagger: 0.045,
        });
        gsap.to(visualRef.current, {
          delay: 1.45,
          scale: 0.65,
          rotate: 0.001,
          duration: 0.7,
          ease: 'power3.inOut',
        });
        gsap.to(screenRef.current, {
          delay: 1.55,
          autoAlpha: 0,
          duration: 0.55,
          ease: 'power2.inOut',
        });
      },
      null,
      0
    );

    tl.call(() => {
      if (onEnter) onEnter();
    }, null, reduced ? 0.15 : 1.55);

    return () => {
      tl.kill();
    };
  }, [onEnter]);

  return (
    <div ref={screenRef} className="loading-screen" aria-hidden="true">
      <div ref={visualRef} className="loading-visual">
        <div className="row">
          <span className="brand">FLUXION</span>
          <span className="pct tabular-nums">
            <span ref={pctRef} className="loading-visual-percentage">
              0
            </span>
            %
          </span>
        </div>
        <div className="loading-bar">
          {SEGMENTS.map((idx) => (
            <i
              key={idx}
              ref={(el) => {
                barsRef.current[idx] = el;
              }}
            />
          ))}
        </div>
        <div ref={wordRef} className="loading-word">
          Booting ...
        </div>
      </div>
    </div>
  );
}
