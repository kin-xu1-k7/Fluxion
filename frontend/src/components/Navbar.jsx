import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { GITHUB_URL } from '../utils/constants.js';
import {
  SCRAMBLE_CHARS,
  isReducedMotion,
  rescrambleElement,
  splitElement,
} from '../utils/scramble.js';

const MENU_ITEMS = [
  { label: '/ Overview', index: '00', target: '#overview' },
  { label: '/ Playground', index: '01', target: '#playground' },
  { label: '/ Algorithms', index: '02', target: '#algorithms' },
];

export function Navbar({ onNavigate, onGoHome }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const itemsRef = useRef([]);

  useEffect(() => {
    itemsRef.current.filter(Boolean).forEach((el) => {
      if (!el.querySelector('.c')) splitElement(el);
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const triggerMenuDecode = () => {
    const chars = itemsRef.current
      .filter(Boolean)
      .flatMap((el) => [...el.querySelectorAll('.c')]);
    if (!chars.length) return;
    gsap.killTweensOf(chars);
    if (isReducedMotion()) {
      gsap.set(chars, { opacity: 1 });
      return;
    }
    gsap.set(chars, { opacity: 0 });
    gsap.to(chars, {
      delay: 0.06,
      duration: 0.22,
      stagger: 0.01,
      overwrite: 'auto',
      scrambleText: {
        text: '{original}',
        speed: 0,
        chars: SCRAMBLE_CHARS,
        tweenLength: false,
        revealDelay: 0.1,
      },
    });
    gsap.to(chars, {
      opacity: 1,
      duration: 0.01,
      delay: 0.06,
      stagger: 0.01,
      overwrite: 'auto',
    });
  };

  const openMenu = () => {
    if (!menuOpen) {
      setMenuOpen(true);
      triggerMenuDecode();
    }
  };

  const closeMenu = () => setMenuOpen(false);

  const handleLinkClick = (e, target) => {
    e.preventDefault();
    closeMenu();
    if (target === '#top') {
      onGoHome?.();
    } else {
      onNavigate?.(target);
    }
  };

  return (
    <header
      className="fx-nav"
      data-navigation-status={menuOpen ? 'active' : 'not-active'}
    >
      <a
        href="#top"
        className="brand-block"
        onClick={(e) => handleLinkClick(e, '#top')}
        aria-label="FLUXION home"
      >
        <span className="logo" data-transition-scramble="0.04">
          FLUXION
        </span>
        <span className="brand-sub" data-transition-scramble="0.0125">
          Engineered for control
          <br />
          Distributed rate limiter
        </span>
      </a>

      <nav
        ref={menuRef}
        className="menu"
        aria-label="Main navigation"
        onMouseLeave={closeMenu}
      >
        <button
          type="button"
          className="menu-tab"
          aria-expanded={menuOpen}
          aria-haspopup="true"
          onMouseEnter={openMenu}
          onClick={() => (menuOpen ? closeMenu() : openMenu())}
        >
          <span className="burger" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <span data-transition-scramble="0.04">Menu</span>
        </button>

        <div className="menu-items" role="menu">
          <a
            href="#top"
            role="menuitem"
            ref={(el) => {
              itemsRef.current[0] = el;
            }}
            onClick={(e) => handleLinkClick(e, '#top')}
            onMouseEnter={(e) => rescrambleElement(e.currentTarget)}
          >
            <span>/ Home</span>
            <span>..</span>
          </a>
          {MENU_ITEMS.map((item, idx) => (
            <a
              key={item.target}
              href={item.target}
              role="menuitem"
              ref={(el) => {
                itemsRef.current[idx + 1] = el;
              }}
              onClick={(e) => handleLinkClick(e, item.target)}
              onMouseEnter={(e) => rescrambleElement(e.currentTarget)}
            >
              <span>{item.label}</span>
              <span>{item.index}</span>
            </a>
          ))}
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noreferrer"
            role="menuitem"
            className="border-t border-[var(--line-subtle)] mt-1 pt-2.5"
            onClick={closeMenu}
          >
            <span>/ GitHub</span>
            <span>↗</span>
          </a>
        </div>
      </nav>
    </header>
  );
}
