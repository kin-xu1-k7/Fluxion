import React, { useCallback, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { STAGE_PANELS } from '../utils/constants.js';
import { decodeChars, rescrambleElement } from '../utils/scramble.js';
import { ArrowDown, ArrowRight, PixelScreenIcon } from '../components/ArrowIcons.jsx';
import { RetroComputerCanvas } from '../components/RetroComputerCanvas.jsx';

gsap.registerPlugin(ScrollTrigger);

const ss = (x) => x * x * (3 - 2 * x);
const clamp01 = (x) => Math.min(1, Math.max(0, x));

export function CrtStage({ onScrollToStep }) {
  const stageRef = useRef(null);
  const howWrapperRef = useRef(null);
  const stepsRef = useRef([]);
  const panelsRef = useRef([]);
  const mWrapRef = useRef(null);
  const mTrackRef = useRef(null);
  const pRef = useRef(-1);

  const getScrollP = useCallback(() => {
    const el = howWrapperRef.current;
    if (!el) return -1;
    const p = -el.getBoundingClientRect().top / window.innerHeight;
    pRef.current = p;
    return p;
  }, []);

  useEffect(() => {
    const howWrapper = howWrapperRef.current;
    const mWrap = mWrapRef.current;
    const mTrack = mTrackRef.current;
    const panels = panelsRef.current.filter(Boolean);
    const steps = stepsRef.current.filter(Boolean);
    if (!howWrapper || !mWrap || !mTrack || panels.length !== 4) return undefined;

    let mobileMode = false;
    let mCur = 0;
    let mActive = -1;

    const decodeOnce = (el) => {
      if (el.__fxDone) return;
      el.__fxDone = true;
      decodeChars(
        [...el.querySelectorAll('.c')],
        parseFloat(el.dataset.scrollScramble) || 0.0125
      );
    };

    const panelScrambles = panels.flatMap((pn) =>
      [...pn.querySelectorAll('[data-scroll-scramble]')]
    );

    const triggers = [];
    panelScrambles.forEach((el) => {
      gsap.set([...el.querySelectorAll('.c')], { opacity: 0 });
      const st = ScrollTrigger.create({
        trigger: el,
        start: '0% 90%',
        onEnter: () => {
          if (!mobileMode) decodeOnce(el);
        },
      });
      triggers.push(st);
    });

    const entryST = {
      trigger: howWrapper,
      start: '0% 0%',
      end: '0% -100%',
      scrub: 0.15,
    };

    const mm = gsap.matchMedia();

    mm.add('(min-width: 991px)', () => {
      mWrap.style.display = 'none';
      const tl = gsap
        .timeline({ scrollTrigger: entryST })
        .from(panels[0], {
          xPercent: 110,
          rotate: 0.001,
          ease: 'power1.out',
          duration: 1,
        })
        .to(
          '.about',
          {
            autoAlpha: 0,
            filter: 'blur(0.5em)',
            scale: 0.8,
            ease: 'none',
            duration: 0.75,
          },
          '<'
        )
        .from(
          '.spline-scene',
          {
            xPercent: -100,
            rotate: 0.001,
            ease: 'power1.out',
            duration: 1,
          },
          '<'
        );
      return () => {
        tl.kill();
      };
    });

    mm.add('(max-width: 990px)', () => {
      mobileMode = true;
      mActive = -1;
      mWrap.style.display = 'block';
      panels.forEach((pn) => mTrack.append(pn));

      const tl = gsap
        .timeline({ scrollTrigger: entryST })
        .from(mWrap, { yPercent: 100, ease: 'power1.out', duration: 1 })
        .to(
          '.about',
          {
            autoAlpha: 0,
            filter: 'blur(0.5em)',
            scale: 0.8,
            ease: 'none',
            duration: 0.75,
          },
          '<'
        )
        .from(
          '.spline-scene',
          {
            xPercent: -100,
            rotate: 0.001,
            ease: 'power1.out',
            duration: 1,
          },
          '<'
        );

      return () => {
        mobileMode = false;
        tl.kill();
        panels.forEach((pn, i) => {
          if (steps[i]) steps[i].append(pn);
        });
        mTrack.style.transform = '';
        ScrollTrigger.refresh();
      };
    });

    const mobileTick = (_t, dt) => {
      if (!mobileMode) return;
      const P = getScrollP();
      const q = P - 1;
      const seg = Math.floor(q);
      const f = q - seg;
      const target =
        q <= 0 ? 0 : q >= 3 ? 3 : seg + ss(clamp01((f - 0.18) / 0.64));
      const clampedDt = Math.min(64, dt || 16.7);
      mCur += (target - mCur) * (1 - Math.pow(1 - 0.14, clampedDt / 16.7));
      mTrack.style.transform = `translate3d(${-mCur * 100}%,0,0)`;
      const active = Math.round(mCur);
      if (active !== mActive && P > -0.2 && panels[active]) {
        mActive = active;
        panels[active]
          .querySelectorAll('[data-scroll-scramble]')
          .forEach(decodeOnce);
      }
    };

    gsap.ticker.add(mobileTick);

    return () => {
      gsap.ticker.remove(mobileTick);
      triggers.forEach((t) => t.kill());
      mm.revert();
    };
  }, [getScrollP]);

  return (
    <section className="stage-wrap" id="about" aria-label="Architecture showcase">
      <div ref={stageRef} className="stage">
        <div className="crt-bg" />
        <div className="crt-flicker" />

        <div className="about home-header-about-text-container">
          <p className="about-text section-about-text" data-split="true">
            <span className="accent">FLUXION</span>{' '}
            <ArrowRight className="ico" /> turns atomic{' '}
            <PixelScreenIcon /> rate limiting{' '}
            <ArrowRight className="ico" /> into predictable traffic.
          </p>
        </div>

        <RetroComputerCanvas getScrollP={getScrollP} stageRef={stageRef} />

        <div ref={mWrapRef} className="m-track-wrap" style={{ display: 'none' }}>
          <div ref={mTrackRef} className="m-track" />
        </div>
      </div>

      <div className="stage-scroll">
        <div className="about-space" />
        <div ref={howWrapperRef} className="section-home-how-first" id="offer">
          {STAGE_PANELS.map((panel, idx) => (
            <div
              key={panel.num}
              ref={(el) => {
                stepsRef.current[idx] = el;
              }}
              className={`how-step${idx === 0 ? ' first' : ''}`}
            >
              <article
                ref={(el) => {
                  panelsRef.current[idx] = el;
                }}
                className="section-how-panel"
                data-panel={panel.index}
              >
                <div className="p-label" data-scroll-scramble="0.0125">
                  / Architecture · {panel.num}
                </div>
                <div className="p-rule">
                  <span className="slashes" aria-hidden="true">
                    {[0, 1, 2, 3].map((s) => (
                      <i key={s} className={s <= idx ? 'on' : ''} />
                    ))}
                  </span>
                </div>
                <button
                  type="button"
                  className="p-scroll"
                  onClick={() =>
                    idx < 3
                      ? onScrollToStep?.(stepsRef.current[idx + 1])
                      : onScrollToStep?.('#overview')
                  }
                  onMouseEnter={(e) => rescrambleElement(e.currentTarget)}
                >
                  <span>{idx < 3 ? 'Scroll down' : 'Overview'}</span>
                  <ArrowDown />
                </button>
                <div className="p-rule2" />
                <div className="p-body">
                  <span className="p-num tabular-nums">{panel.num}</span>
                  <div>
                    <h2 className="p-word" data-scroll-scramble="0.08">
                      {panel.word}
                    </h2>
                    <p className="p-copy" data-scroll-scramble="0.0125">
                      {panel.copy}
                    </p>
                  </div>
                </div>
              </article>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
