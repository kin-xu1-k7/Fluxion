import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { Github } from 'lucide-react';
import { GITHUB_URL, MEDIA_URLS } from '../utils/constants.js';
import { decodeChars, isReducedMotion, rescrambleElement } from '../utils/scramble.js';
import { ArrowRight } from '../components/ArrowIcons.jsx';

const SCREEN = { x: 790, y: 368, w: 365, h: 260 };
const BOOT_LINES = [
  'booting rate limiter...',
  'loading sliding window...',
  'loading token bucket...',
  'ready.',
];

export function HeroDive({
  onCursorText,
  onNavigateToPlayground,
  controllerRef,
  onStateChange,
}) {
  const heroRef = useRef(null);
  const loopWrapRef = useRef(null);
  const loopVidRef = useRef(null);
  const diveVidRef = useRef(null);
  const retVidRef = useRef(null);
  const wrapRef = useRef(null);
  const shadeRef = useRef(null);
  const bootRef = useRef(null);
  const clickRef = useRef(null);
  const h1Line1Ref = useRef(null);
  const h1Line2Ref = useRef(null);
  const cornerRef = useRef(null);
  const skipRef = useRef(null);
  const hairlineRef = useRef(null);

  const bootGenRef = useRef(0);
  const timersRef = useRef([]);
  const autoTimerRef = useRef(null);
  const stateRef = useRef('idle');

  const clearTimers = () => {
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
    if (autoTimerRef.current) {
      window.clearTimeout(autoTimerRef.current);
      autoTimerRef.current = null;
    }
  };

  const setHeroState = (next) => {
    stateRef.current = next;
    onStateChange?.(next);
  };

  const placeBoot = () => {
    const bootEl = bootRef.current;
    if (!bootEl) return;
    const s = Math.max(window.innerWidth / 1920, window.innerHeight / 1080);
    const ox = (window.innerWidth - 1920 * s) / 2;
    const oy = (window.innerHeight - 1080 * s) / 2;
    bootEl.style.left = `${ox + (SCREEN.x + 26) * s}px`;
    bootEl.style.top = `${oy + (SCREEN.y + 34) * s}px`;
    bootEl.style.setProperty('--bootfs', `${Math.max(7, 17 * s)}px`);
  };

  const typeBoot = () => {
    const bootEl = bootRef.current;
    if (!bootEl) return;
    let html = '';
    let li = 0;
    let ci = 0;
    const gen = ++bootGenRef.current;

    const tick = () => {
      if (gen !== bootGenRef.current || !bootRef.current) return;
      if (li >= BOOT_LINES.length) {
        bootRef.current.innerHTML = `${html}<span class="blink">_</span>`;
        return;
      }
      const line = BOOT_LINES[li];
      ci += 1;
      bootRef.current.innerHTML = `${html}<span class="gt">&gt;</span> ${line.slice(0, ci)}<span class="blink">_</span>`;
      if (ci >= line.length) {
        html += `<span class="gt">&gt;</span> ${line}\n`;
        li += 1;
        ci = 0;
        timersRef.current.push(window.setTimeout(tick, 110));
      } else {
        timersRef.current.push(window.setTimeout(tick, 18));
      }
    };
    tick();
  };

  const revealAboutChars = (fast = true) => {
    const aboutChars = [...document.querySelectorAll('.about-text .c')];
    if (!aboutChars.length) return;
    if (isReducedMotion()) {
      gsap.set(aboutChars, { opacity: 1 });
      return;
    }
    if (fast) {
      gsap.to(aboutChars, {
        duration: 0.15,
        stagger: 0.015,
        overwrite: true,
        scrambleText: {
          text: '{original}',
          speed: 0,
          chars: '01',
          tweenLength: false,
          revealDelay: 0.15,
        },
      });
      gsap.set(aboutChars, { opacity: 1, stagger: 0.015 });
    } else {
      gsap.killTweensOf(aboutChars);
      gsap.set(aboutChars, { opacity: 1 });
    }
  };

  const finishDive = (instant = false) => {
    clearTimers();
    if (stateRef.current === 'done') return;
    setHeroState('done');
    revealAboutChars(false);
    onCursorText?.(null);
    if (clickRef.current) clickRef.current.style.display = 'none';
    if (heroRef.current) heroRef.current.style.pointerEvents = 'none';
    gsap.to(heroRef.current, {
      autoAlpha: 0,
      duration: instant ? 0.4 : 0.55,
      ease: 'power2.inOut',
      onComplete: () => {
        if (stateRef.current === 'done' && heroRef.current) {
          heroRef.current.style.display = 'none';
          diveVidRef.current?.pause();
          loopVidRef.current?.pause();
        }
      },
    });
  };

  const diveDone = () => {
    if (stateRef.current === 'done') return;
    setHeroState('done');
    revealAboutChars(true);
    if (heroRef.current) heroRef.current.style.pointerEvents = 'none';
    gsap.to(heroRef.current, {
      autoAlpha: 0,
      duration: 0.9,
      ease: 'power2.inOut',
      delay: 0.15,
      onComplete: () => {
        if (stateRef.current === 'done' && heroRef.current) {
          heroRef.current.style.display = 'none';
          diveVidRef.current?.pause();
        }
      },
    });
  };

  const startDive = () => {
    if (stateRef.current !== 'idle') return;
    setHeroState('diving');
    clearTimers();
    if (clickRef.current) clickRef.current.style.display = 'none';
    onCursorText?.(null);

    const aboutChars = [...document.querySelectorAll('.about-text .c')];
    gsap.set(aboutChars, { opacity: 0 });

    const reduced = isReducedMotion();
    if (reduced) {
      finishDive(true);
      return;
    }

    const zoomVid = diveVidRef.current;
    const retVid = retVidRef.current;
    const DIVE_RATE = 1.35;
    const rawDur =
      zoomVid && zoomVid.duration && Number.isFinite(zoomVid.duration)
        ? zoomVid.duration
        : 6.16;
    const dur = rawDur / DIVE_RATE;

    gsap.set(retVid, { autoAlpha: 0 });
    gsap.set(zoomVid, { autoAlpha: 1 });
    gsap.set(shadeRef.current, { opacity: 1 });

    if (zoomVid) {
      zoomVid.pause();
      zoomVid.currentTime = 0;
      zoomVid.playbackRate = DIVE_RATE;
      zoomVid.play().catch(() => {});
    }

    timersRef.current.push(window.setTimeout(diveDone, Math.max(0.8, dur - 0.85) * 1000));

    gsap.fromTo(
      wrapRef.current,
      { opacity: 0 },
      {
        opacity: 1,
        duration: 0.35,
        ease: 'sine.inOut',
        onComplete: () => {
          timersRef.current.push(
            window.setTimeout(() => {
              if (loopWrapRef.current) loopWrapRef.current.style.display = 'none';
              loopVidRef.current?.pause();
            }, 400)
          );
        },
      }
    );
    gsap.to(shadeRef.current, {
      opacity: 0,
      duration: 1.2,
      delay: 0.2,
      ease: 'sine.inOut',
    });
    gsap.to(bootRef.current, { autoAlpha: 0, duration: 0.25, ease: 'sine.out' });
    gsap.fromTo(
      h1Line1Ref.current,
      { xPercent: 0, rotate: 0.001 },
      { xPercent: -100, rotate: 0.001, duration: 1.1, ease: 'power3.in' }
    );
    gsap.fromTo(
      h1Line2Ref.current,
      { xPercent: 0, rotate: 0.001 },
      { xPercent: 100, rotate: 0.001, duration: 1.1, ease: 'power3.in' }
    );
    gsap.fromTo(
      [cornerRef.current, skipRef.current, hairlineRef.current],
      { autoAlpha: 1 },
      { autoAlpha: 0, duration: 0.9, ease: 'power3.in' }
    );
  };

  const skipIntro = (e) => {
    e?.stopPropagation();
    if (stateRef.current !== 'idle') return;
    clearTimers();
    setHeroState('done');
    onCursorText?.(null);
    if (clickRef.current) clickRef.current.style.display = 'none';
    if (heroRef.current) heroRef.current.style.pointerEvents = 'none';
    gsap.fromTo(
      [
        loopWrapRef.current,
        h1Line1Ref.current,
        h1Line2Ref.current,
        cornerRef.current,
        skipRef.current,
        hairlineRef.current,
      ],
      { autoAlpha: 1 },
      { autoAlpha: 0, duration: 0.5, ease: 'power3.inOut' }
    );
    revealAboutChars(false);
    gsap.fromTo(
      '.about',
      { autoAlpha: 0 },
      { autoAlpha: 1, duration: 0.55, ease: 'power3.inOut' }
    );
    gsap.to(heroRef.current, {
      autoAlpha: 0,
      duration: 0.55,
      ease: 'power3.inOut',
      onComplete: () => {
        if (stateRef.current === 'done' && heroRef.current) {
          heroRef.current.style.display = 'none';
          loopVidRef.current?.pause();
        }
      },
    });
  };

  const returnToHero = () => {
    if (stateRef.current !== 'done') return;
    setHeroState('returning');
    clearTimers();

    const hh = heroRef.current;
    if (!hh) return;
    gsap.killTweensOf([hh, wrapRef.current, shadeRef.current, bootRef.current]);
    hh.style.display = '';
    hh.style.pointerEvents = '';
    if (loopWrapRef.current) {
      loopWrapRef.current.style.display = '';
      gsap.set(loopWrapRef.current, { autoAlpha: 1 });
    }
    diveVidRef.current?.pause();
    if (loopVidRef.current) {
      loopVidRef.current.pause();
      loopVidRef.current.currentTime = 0;
    }

    gsap.set(h1Line1Ref.current, { xPercent: -100, autoAlpha: 1 });
    gsap.set(h1Line2Ref.current, { xPercent: 100, autoAlpha: 1 });
    gsap.set([cornerRef.current, skipRef.current, hairlineRef.current], {
      autoAlpha: 0,
    });
    gsap.set(bootRef.current, { autoAlpha: 0 });
    if (bootRef.current) bootRef.current.innerHTML = '';

    const land = () => {
      setHeroState('idle');
      if (clickRef.current) clickRef.current.style.display = '';
      loopVidRef.current?.play().catch(() => {});
      const reduced = isReducedMotion();
      gsap.to([h1Line1Ref.current, h1Line2Ref.current], {
        xPercent: 0,
        rotate: 0.001,
        duration: reduced ? 0.01 : 1.5,
        ease: 'power4.out',
      });
      gsap.to([cornerRef.current, skipRef.current, hairlineRef.current], {
        autoAlpha: 1,
        duration: 0.8,
        ease: 'power2.out',
      });
      if (cornerRef.current) {
        decodeChars([...cornerRef.current.querySelectorAll('.c')], 0.0125);
      }
      gsap.to(bootRef.current, { autoAlpha: 1, duration: 0.3, delay: 0.4 });
      timersRef.current.push(window.setTimeout(typeBoot, 500));
    };

    if (isReducedMotion()) {
      gsap.set(wrapRef.current, { opacity: 0 });
      gsap.fromTo(hh, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6 });
      land();
      return;
    }

    const retVid = retVidRef.current;
    const RET_START = 1.0;
    const RET_RATE = 1.75;
    gsap.set(diveVidRef.current, { autoAlpha: 0 });
    gsap.set(retVid, { autoAlpha: 1 });
    gsap.set(wrapRef.current, { opacity: 1 });
    gsap.set(shadeRef.current, { opacity: 0 });

    const rd =
      ((retVid && retVid.duration && Number.isFinite(retVid.duration)
        ? retVid.duration
        : 6.16) -
        RET_START) /
      RET_RATE;

    if (retVid) {
      retVid.pause();
      retVid.currentTime = RET_START;
      retVid.playbackRate = RET_RATE;
      retVid.play().catch(() => {});
    }

    gsap.fromTo(hh, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, ease: 'sine.inOut' });
    gsap.to(shadeRef.current, {
      opacity: 1,
      duration: 1.6,
      delay: Math.max(0, rd - 1.7),
      ease: 'sine.inOut',
    });
    timersRef.current.push(window.setTimeout(land, Math.max(0, rd - 0.55) * 1000));
    gsap.to(wrapRef.current, {
      opacity: 0,
      duration: 0.45,
      delay: Math.max(0, rd - 0.45),
      ease: 'sine.inOut',
      onComplete: () => retVid?.pause(),
    });
  };

  useEffect(() => {
    placeBoot();
    window.addEventListener('resize', placeBoot);
    loopVidRef.current?.play().catch(() => {});

    if (controllerRef) {
      controllerRef.current = {
        startDive,
        finishDive,
        returnToHero,
        getState: () => stateRef.current,
        getDiveTime: () => diveVidRef.current?.currentTime || 0,
        triggerEnter: () => {
          const reduced = isReducedMotion();
          timersRef.current.push(
            window.setTimeout(() => {
              document.querySelectorAll('[data-transition-scramble]').forEach((el) => {
                decodeChars(
                  [...el.querySelectorAll('.c')],
                  Math.min(0.035, (parseFloat(el.dataset.transitionScramble) || 0.0125) * 0.65),
                  0.24,
                  0.12
                );
              });
              timersRef.current.push(window.setTimeout(typeBoot, 200));
            }, 120)
          );
          autoTimerRef.current = window.setTimeout(
            () => startDive(),
            reduced ? 400 : 2600
          );
        },
      };
    }

    return () => {
      clearTimers();
      bootGenRef.current += 1;
      window.removeEventListener('resize', placeBoot);
    };
  }, []);

  return (
    <section ref={heroRef} className="home-header" aria-label="FLUXION intro">
      <div ref={loopWrapRef} className="overlay-video-loop">
        <video
          ref={loopVidRef}
          id="header-home-loop"
          src={MEDIA_URLS.heroLoopVideo}
          poster={MEDIA_URLS.heroPoster}
          muted
          loop
          playsInline
          autoPlay
          preload="auto"
        />
        <div ref={bootRef} className="crt-boot" id="crt-boot" aria-hidden="true" />
        <div className="grain" aria-hidden="true" />
      </div>

      <div
        ref={clickRef}
        className="home-click"
        role="button"
        tabIndex={0}
        aria-label="Enter FLUXION rate limiter"
        onClick={startDive}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            startDive();
          }
        }}
        onMouseEnter={() => {
          if (stateRef.current === 'idle') onCursorText?.('Click to enter');
        }}
        onMouseLeave={() => onCursorText?.(null)}
      />

      <h1 className="home-h1">
        <span
          ref={h1Line1Ref}
          className="line"
          data-transition-scramble="0.075"
        >
          Distributed
        </span>
        <span
          ref={h1Line2Ref}
          className="line"
          data-transition-scramble="0.075"
        >
          Rate Limiting
        </span>
        <span className="sub-line" data-transition-scramble="0.02">
          Engineered for Control.
        </span>
      </h1>

      <div ref={cornerRef} className="corner-text">
        <p data-transition-scramble="0.0125" className="text-[var(--text)]">
          A Redis-backed rate limiter built to control request traffic with precision.
        </p>
        <div className="hero-actions">
          <button
            type="button"
            className="hero-btn-primary"
            onClick={(e) => {
              e.stopPropagation();
              onNavigateToPlayground?.();
            }}
          >
            <span>Try Playground</span>
            <ArrowRight />
          </button>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noreferrer"
            className="hero-btn-secondary"
            onClick={(e) => e.stopPropagation()}
          >
            <Github className="w-3.5 h-3.5" />
            <span>View on GitHub</span>
          </a>
        </div>
      </div>

      <button
        ref={skipRef}
        type="button"
        className="skip link-skip-intro"
        onClick={skipIntro}
        onMouseEnter={(e) => rescrambleElement(e.currentTarget)}
      >
        <span data-transition-scramble="0.03">Skip intro</span>
        <ArrowRight />
      </button>

      <div ref={hairlineRef} className="hero-line" aria-hidden="true" />

      <div ref={wrapRef} className="transition-wrap">
        <video
          ref={diveVidRef}
          id="header-home-transition"
          src={MEDIA_URLS.diveVideo}
          muted
          playsInline
          preload="auto"
        />
        <video
          ref={retVidRef}
          id="header-home-return"
          src={MEDIA_URLS.returnVideo}
          muted
          playsInline
          preload="auto"
        />
        <div ref={shadeRef} className="transition-shade" />
      </div>
    </section>
  );
}
