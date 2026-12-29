import React, { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { MotionConfig } from 'framer-motion';
import { decodeChars, splitElement } from './utils/scramble.js';
import { Loader } from './components/Loader.jsx';
import { Navbar } from './components/Navbar.jsx';
import { CursorBubble } from './components/CursorBubble.jsx';
import { HeroDive } from './sections/HeroDive.jsx';
import { CrtStage } from './sections/CrtStage.jsx';
import { OverviewSection } from './sections/OverviewSection.jsx';
import { PlaygroundSection } from './sections/PlaygroundSection.jsx';
import { AlgorithmsSection } from './sections/AlgorithmsSection.jsx';
import { Footer } from './sections/Footer.jsx';

gsap.registerPlugin(ScrollTrigger);

const expoOut = (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t));

export default function App() {
  const lenisRef = useRef(null);
  const heroCtrlRef = useRef(null);
  const doneAtRef = useRef(0);
  const loaderDoneRef = useRef(false);

  const [cursorText, setCursorText] = useState(null);

  useEffect(() => {
    window.history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);

    const setVh = () => {
      document.documentElement.style.setProperty('--vh', `${window.innerHeight * 0.01}px`);
    };
    setVh();
    window.addEventListener('resize', setVh);

    // Split scramble elements once on mount
    document
      .querySelectorAll('[data-transition-scramble],[data-scroll-scramble],[data-split]')
      .forEach((el) => {
        if (!el.querySelector('.c')) splitElement(el);
      });

    // Set up non-panel scroll scrambles
    const triggers = [];
    document.querySelectorAll('[data-scroll-scramble]').forEach((el) => {
      if (el.closest('.section-how-panel')) return;
      gsap.set([...el.querySelectorAll('.c')], { opacity: 0 });
      const st = ScrollTrigger.create({
        trigger: el,
        start: '0% 90%',
        onEnter: () => {
          if (el.__fxDone) return;
          el.__fxDone = true;
          decodeChars(
            [...el.querySelectorAll('.c')],
            parseFloat(el.dataset.scrollScramble) || 0.02
          );
        },
      });
      triggers.push(st);
    });

    // Lenis smooth scroll synced with GSAP ticker
    const lenis = new Lenis({ duration: 0.85, autoRaf: false, smoothWheel: true });
    lenisRef.current = lenis;
    lenis.on('scroll', ScrollTrigger.update);

    const rafTick = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(rafTick);
    gsap.ticker.lagSmoothing(0);
    lenis.stop();

    // Reversible dive / return scroll intent
    let lastIntent = 0;
    const handleIntent = (up) => {
      const now = performance.now();
      if (now - lastIntent < 400) return;
      const ctrl = heroCtrlRef.current;
      if (!ctrl) return;
      const state = ctrl.getState();

      if (state === 'done') {
        if (up && lenis.scroll <= 1 && now - doneAtRef.current > 700) {
          lastIntent = now;
          lenis.stop();
          lenis.scrollTo(0, { immediate: true, force: true });
          ctrl.returnToHero();
        }
        return;
      }

      lastIntent = now;
      if (up) return;
      if (state === 'idle' && loaderDoneRef.current) {
        ctrl.startDive();
      } else if (state === 'diving' && ctrl.getDiveTime() > 3.2) {
        ctrl.finishDive(false);
      }
    };

    const onWheel = (e) => {
      if (e.deltaY) handleIntent(e.deltaY < 0);
    };
    let touchY = null;
    const onTouchStart = (e) => {
      touchY = e.touches[0].clientY;
    };
    const onTouchMove = (e) => {
      if (touchY === null) return;
      const dy = e.touches[0].clientY - touchY;
      if (Math.abs(dy) > 12) {
        handleIntent(dy > 0);
        touchY = null;
      }
    };
    const onKeyDown = (e) => {
      if (e.target !== document.body && e.target !== document.documentElement) return;
      if (['ArrowDown', 'PageDown', ' ', 'End'].includes(e.key)) handleIntent(false);
      else if (['ArrowUp', 'PageUp', 'Home'].includes(e.key)) handleIntent(true);
    };

    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('resize', setVh);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('keydown', onKeyDown);
      triggers.forEach((t) => t.kill());
      gsap.ticker.remove(rafTick);
      lenis.destroy();
    };
  }, []);

  const handleLoaderEnter = useCallback(() => {
    loaderDoneRef.current = true;
    lenisRef.current?.scrollTo(0, { immediate: true, force: true });
    heroCtrlRef.current?.triggerEnter();
  }, []);

  const handleHeroStateChange = useCallback((state) => {
    if (state === 'done') {
      lenisRef.current?.start();
      doneAtRef.current = performance.now();
    } else if (state === 'returning') {
      lenisRef.current?.stop();
    }
  }, []);

  const goTo = useCallback((target) => {
    const ctrl = heroCtrlRef.current;
    if (ctrl?.getState() === 'returning') return;
    if (ctrl && ctrl.getState() !== 'done') {
      ctrl.finishDive(true);
    }
    lenisRef.current?.start();
    if (target instanceof HTMLElement) {
      lenisRef.current?.scrollTo(target, { duration: 0.8, easing: expoOut, force: true });
    } else {
      lenisRef.current?.scrollTo(target, { duration: 0.8, easing: expoOut, force: true });
    }
  }, []);

  const goHome = useCallback(() => {
    const ctrl = heroCtrlRef.current;
    if (ctrl?.getState() === 'done') {
      lenisRef.current?.scrollTo(0, {
        duration: 0.75,
        easing: expoOut,
        force: true,
        onComplete: () => {
          doneAtRef.current = 0;
          lenisRef.current?.stop();
          ctrl.returnToHero();
        },
      });
    }
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <Loader onEnter={handleLoaderEnter} />
      <Navbar onNavigate={goTo} onGoHome={goHome} />

      <HeroDive
        controllerRef={heroCtrlRef}
        onCursorText={setCursorText}
        onNavigateToPlayground={() => goTo('#playground')}
        onStateChange={handleHeroStateChange}
      />

      <main id="top">
        <CrtStage onScrollToStep={goTo} />
        <OverviewSection />
        <PlaygroundSection />
        <AlgorithmsSection />
      </main>

      <Footer onNavigate={goTo} onGoHome={goHome} />
      <CursorBubble activeText={cursorText} speed={0.15} />
    </MotionConfig>
  );
}
