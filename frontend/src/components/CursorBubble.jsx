import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
import { SCRAMBLE_CHARS, isReducedMotion } from '../utils/scramble.js';

gsap.registerPlugin(ScrambleTextPlugin);

export function CursorBubble({ activeText, speed = 0.15 }) {
  const wrapRef = useRef(null);
  const textRef = useRef(null);
  const speedRef = useRef(speed);
  const mPosRef = useRef({
    x: typeof window !== 'undefined' ? window.innerWidth / 2 : 0,
    y: typeof window !== 'undefined' ? window.innerHeight / 2 : 0,
  });
  const cPosRef = useRef({ ...mPosRef.current });

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;

    const xSet = gsap.quickSetter(el, 'x', 'px');
    const ySet = gsap.quickSetter(el, 'y', 'px');

    const handleMove = (e) => {
      mPosRef.current.x = e.clientX;
      mPosRef.current.y = e.clientY;
    };

    const tick = () => {
      const ratio = Math.min(gsap.ticker.deltaRatio(), 3);
      const dt = 1 - Math.pow(1 - speedRef.current, ratio);
      cPosRef.current.x += (mPosRef.current.x - cPosRef.current.x) * dt;
      cPosRef.current.y += (mPosRef.current.y - cPosRef.current.y) * dt;
      xSet(cPosRef.current.x);
      ySet(cPosRef.current.y);
    };

    window.addEventListener('mousemove', handleMove, { passive: true });
    gsap.ticker.add(tick);

    return () => {
      window.removeEventListener('mousemove', handleMove);
      gsap.ticker.remove(tick);
    };
  }, []);

  useEffect(() => {
    if (!activeText || !textRef.current) return;
    textRef.current.textContent = activeText;
    if (!isReducedMotion()) {
      gsap.to(textRef.current, {
        duration: 0.8,
        delay: 0.25,
        overwrite: true,
        scrambleText: { text: '{original}', speed: 0.8, chars: SCRAMBLE_CHARS },
      });
    }
  }, [activeText]);

  return (
    <div
      ref={wrapRef}
      className="custom-cursor"
      data-cursor-bubble={activeText ? 'active' : 'not-active'}
      aria-hidden="true"
    >
      <div className="cursor-bubble">
        <span ref={textRef} className="cursor-text">
          {activeText || 'Click to enter'}
        </span>
      </div>
    </div>
  );
}
