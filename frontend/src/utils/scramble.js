import gsap from 'gsap';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';

gsap.registerPlugin(ScrambleTextPlugin);

export const SCRAMBLE_CHARS = '01';

export function isReducedMotion() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function splitElement(el) {
  if (!el) return [];
  const walk = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) {
            frag.append(document.createTextNode(' '));
            return;
          }
          const w = document.createElement('span');
          w.className = 'w';
          [...part].forEach((ch) => {
            const c = document.createElement('span');
            c.className = 'c';
            c.textContent = ch;
            c.dataset.o = ch;
            w.append(c);
          });
          frag.append(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== 'svg' && n.tagName !== 'SVG' && n.tagName !== 'BR') {
        walk(n);
      }
    });
  };
  walk(el);
  return [...el.querySelectorAll('.c')];
}

export function decodeChars(chars, stagger = 0.0125, duration = 0.3, revealDelay = 0.2) {
  if (!chars || !chars.length) return;
  if (isReducedMotion()) {
    gsap.set(chars, { opacity: 1 });
    return;
  }
  gsap.to(chars, {
    duration,
    stagger,
    overwrite: true,
    scrambleText: {
      text: '{original}',
      speed: 0,
      chars: SCRAMBLE_CHARS,
      tweenLength: false,
      revealDelay,
    },
  });
  gsap.set(chars, { opacity: 1, stagger });
}

export function rescrambleElement(el) {
  if (!el || isReducedMotion()) return;
  const chars = [...el.querySelectorAll('.c')];
  if (!chars.length) return;
  gsap.to(chars, {
    duration: 0.24,
    stagger: 0.016,
    overwrite: true,
    scrambleText: {
      text: '{original}',
      speed: 0,
      chars: SCRAMBLE_CHARS,
      tweenLength: false,
      revealDelay: 0.12,
    },
  });
}
