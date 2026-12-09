import React, { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Full-screen intro that plays the stadium floodlights clip once per browser
 * session when the site is opened on the Home page, then fades into the app.
 *
 * - Skippable (button or Esc).
 * - Never blocks the site: any video error, blocked autoplay or stall dismisses it.
 * - Skipped entirely for people who prefer reduced motion.
 * - The app keeps loading underneath, so data is ready when the intro ends.
 */

const SESSION_KEY = 'pl_quicky_intro_played';
const VIDEO_SRC = '/videos/stadium-floodlights.mp4';
const FADE_MS = 700;
const FAILSAFE_MS = 10000; // clip is ~6s; never keep the overlay longer than this

function shouldPlayIntro() {
  if (typeof window === 'undefined') return false;

  // Only when the visitor lands on Home (deep links open straight to their page)
  if (window.location.pathname !== '/') return false;

  try {
    if (window.sessionStorage.getItem(SESSION_KEY)) return false;
  } catch {
    // Storage unavailable (e.g. strict privacy mode): still fine to play once
  }

  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return false;
  }

  return true;
}

function markPlayed() {
  try {
    window.sessionStorage.setItem(SESSION_KEY, '1');
  } catch {
    // ignore storage errors
  }
}

export default function IntroSplash() {
  const [visible, setVisible] = useState(shouldPlayIntro);
  const [leaving, setLeaving] = useState(false);
  const videoRef = useRef(null);
  const closingRef = useRef(false);

  const close = useCallback((reason, immediate = false) => {
    if (closingRef.current) return;
    closingRef.current = true;
    if (import.meta.env.DEV) console.info(`[IntroSplash] closed: ${reason}`);
    markPlayed();

    if (immediate) {
      setVisible(false);
      return;
    }

    setLeaving(true);
    window.setTimeout(() => setVisible(false), FADE_MS);
  }, []);

  useEffect(() => {
    if (!visible) return undefined;

    // Lock page scroll while the intro covers the screen
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (event) => {
      if (event.key === 'Escape') close('escape key');
    };
    window.addEventListener('keydown', onKey);

    const failsafe = window.setTimeout(() => close('failsafe timeout'), FAILSAFE_MS);

    // Autoplay can be refused by the browser; if so, skip the intro instantly
    const video = videoRef.current;
    if (video) {
      const attempt = video.play();
      if (attempt && typeof attempt.catch === 'function') {
        attempt.catch((err) => close(`autoplay refused (${err?.name})`, true));
      }
    }

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKey);
      window.clearTimeout(failsafe);
    };
  }, [visible, close]);

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="PL QUICKY intro"
      className={`fixed inset-0 z-[100] bg-pl-dark transition-opacity ease-out ${
        leaving ? 'opacity-0' : 'opacity-100'
      }`}
      style={{ transitionDuration: `${FADE_MS}ms` }}
    >
      {/* Landscape: fill the screen. Portrait (phones): show the 16:9 clip at
          1.5x width, vertically centred, with its top/bottom edges faded out. */}
      <video
        ref={videoRef}
        src={VIDEO_SRC}
        className="absolute inset-0 h-full w-full object-cover portrait:inset-auto portrait:left-1/2 portrait:top-1/2 portrait:h-auto portrait:w-[150%] portrait:max-w-none portrait:-translate-x-1/2 portrait:-translate-y-1/2 portrait:[mask-image:linear-gradient(to_bottom,transparent,black_18%,black_82%,transparent)]"
        muted
        playsInline
        autoPlay
        preload="auto"
        aria-hidden="true"
        onEnded={() => close('video ended')}
        onError={() => close('video error', true)}
      />

      {/* Soft bottom fade so the skip control stays readable */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-pl-dark/80 to-transparent" />

      <button
        type="button"
        onClick={() => close('skip button')}
        autoFocus
        className="absolute bottom-6 right-6 rounded-xl border border-pl-border bg-pl-card/80 px-4 py-2 text-xs font-bold uppercase tracking-wider text-pl-lavender backdrop-blur-md transition-colors hover:border-pl-pink/60 hover:text-white"
      >
        Skip intro
      </button>
    </div>
  );
}
