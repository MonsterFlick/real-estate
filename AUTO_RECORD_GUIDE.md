# `/auto` Screen-Recording Endpoint Blueprint

A drop-in guide for adding a `/auto` route to any Next.js (App Router) or React + Lenis website so you can record clean, hands-free walkthrough videos.

## What `/auto` Does
1. **Waits for loading animations & fonts** (`document.fonts.ready`, preloader/splash elements disappearing, and a settle buffer).
2. **Auto-clicks entry popups & gates** (e.g., *"Yes, continue"*, *"Accept"*, *"Continue"*, *"Enter"*, *"I agree"*, cookie/age/region modals) so recording never stalls on a dialog.
3. **Smooth-scrolls section by section** using Lenis (`easeInOutCubic`), pausing **1 second (`1000ms`)** at every section/waypoint.
4. **Supports recording controls**: `Space` to pause/resume, `R` to restart from the top, and auto-cancels on manual wheel/touch input.

---

## 1. Reusable Hook: `src/hooks/useAutoRecord.ts`

```ts
'use client';

import { useEffect } from 'react';
import type Lenis from 'lenis';

export interface AutoWaypoint {
  /** Return the target scroll Y in pixels */
  target: () => number;
  /** Scroll duration in seconds (default: 1.6) */
  duration?: number;
  /** Pause duration in ms after reaching this waypoint (default: 1000) */
  pauseMs?: number;
}

interface UseAutoRecordOptions {
  enabled: boolean;
  lenisRef: React.RefObject<Lenis | null>;
  waypoints: AutoWaypoint[];
  /** Selectors for any loading overlay/preloader that must disappear first */
  loaderSelectors?: string[];
  /** Button text patterns to auto-click if a popup/gate appears */
  popupButtonTexts?: RegExp[];
  /** Extra settle time in ms after loader & popups clear (default: 800) */
  initialSettleMs?: number;
}

const DEFAULT_LOADER_SELECTORS = [
  '[data-preloader]',
  '[data-loading="true"]',
  '.preloader',
  '.loading-screen',
];

const DEFAULT_POPUP_TEXTS = [
  /^yes,?\s*continue$/i,
  /^continue$/i,
  /^accept(\s+all)?$/i,
  /^i\s*agree$/i,
  /^enter(\s+site)?$/i,
  /^got\s*it$/i,
  /^ok$/i,
];

const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export function useAutoRecord({
  enabled,
  lenisRef,
  waypoints,
  loaderSelectors = DEFAULT_LOADER_SELECTORS,
  popupButtonTexts = DEFAULT_POPUP_TEXTS,
  initialSettleMs = 800,
}: UseAutoRecordOptions) {
  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;
    let paused = false;
    let runToken = 0;

    const sleep = (ms: number) =>
      new Promise<void>((resolve) => {
        const start = performance.now();
        const tick = () => {
          if (cancelled) return resolve();
          if (!paused && performance.now() - start >= ms) return resolve();
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });

    const waitWhilePaused = () =>
      new Promise<void>((resolve) => {
        const tick = () => {
          if (cancelled || !paused) return resolve();
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });

    // 1. Wait for fonts + loading animations/preloaders to finish
    const waitForReady = async () => {
      if ('fonts' in document) {
        await document.fonts.ready;
      }

      const maxWaitMs = 12000;
      const start = performance.now();

      while (!cancelled && performance.now() - start < maxWaitMs) {
        const activeLoader = loaderSelectors.some((sel) => {
          const el = document.querySelector<HTMLElement>(sel);
          if (!el) return false;
          const style = window.getComputedStyle(el);
          return (
            style.display !== 'none' &&
            style.visibility !== 'hidden' &&
            parseFloat(style.opacity || '1') > 0.05
          );
        });

        if (!activeLoader) break;
        await sleep(150);
      }

      await sleep(initialSettleMs);
    };

    // 2. Auto-click confirmation popups (e.g., "Yes, continue", cookie/age gates)
    const dismissPopups = async () => {
      const candidates = Array.from(
        document.querySelectorAll<HTMLElement>('button, [role="button"], a'),
      );

      for (const el of candidates) {
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;

        const label = (el.innerText || el.getAttribute('aria-label') || '').trim();
        if (popupButtonTexts.some((pattern) => pattern.test(label))) {
          el.click();
          await sleep(450);
        }
      }
    };

    // 3. Smooth scroll step
    const scrollStep = async (target: number, durationSec: number, token: number) => {
      if (cancelled || token !== runToken) return;
      await waitWhilePaused();
      if (cancelled || token !== runToken) return;

      const lenis = lenisRef.current;
      if (lenis) {
        lenis.scrollTo(target, {
          duration: durationSec,
          easing: easeInOutCubic,
          lock: false,
        });
      } else {
        window.scrollTo({ top: target, behavior: 'smooth' });
      }
      await sleep(durationSec * 1000);
    };

    const runSequence = async (token: number) => {
      await waitForReady();
      if (cancelled || token !== runToken) return;

      await dismissPopups();
      if (cancelled || token !== runToken) return;

      for (const wp of waypoints) {
        if (cancelled || token !== runToken) return;
        await scrollStep(wp.target(), wp.duration ?? 1.6, token);
        if (cancelled || token !== runToken) return;
        await sleep(wp.pauseMs ?? 1000);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        paused = !paused;
      } else if (e.key === 'r' || e.key === 'R') {
        paused = false;
        runToken += 1;
        lenisRef.current?.scrollTo(0, { immediate: true });
        void runSequence(runToken);
      }
    };

    const stopOnUserScroll = () => {
      cancelled = true;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('wheel', stopOnUserScroll, { passive: true, once: true });
    window.addEventListener('touchstart', stopOnUserScroll, { passive: true, once: true });

    void runSequence(runToken);

    return () => {
      cancelled = true;
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('wheel', stopOnUserScroll);
      window.removeEventListener('touchstart', stopOnUserScroll);
    };
  }, [enabled, lenisRef, waypoints, loaderSelectors, popupButtonTexts, initialSettleMs]);
}
```

---

## 2. Wire into Your Page Component

Add section IDs (`#hero`, `#features`, `#pricing`, `#footer`) to your sections, then pass `autoRecord` into your client wrapper:

```tsx
// src/app/auto/page.tsx
import { HomeClient } from '@/components/HomeClient';

export default function AutoRecordPage() {
  return <HomeClient autoRecord />;
}
```

Inside `HomeClient`:

```ts
const getTop = (id: string) => {
  const el = document.getElementById(id);
  return el ? el.getBoundingClientRect().top + window.scrollY : 0;
};

useAutoRecord({
  enabled: autoRecord,
  lenisRef,
  waypoints: [
    { target: () => getTop('section-1'), duration: 1.8, pauseMs: 1000 },
    { target: () => getTop('section-2'), duration: 1.8, pauseMs: 1000 },
    {
      target: () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight),
      duration: 1.6,
      pauseMs: 1000,
    },
  ],
});
```

---

## 3. Tips for Other Sites
- **Preloader / Intro Animation:** Tag your intro loader with `data-preloader` (or pass its class in `loaderSelectors`) so `/auto` automatically waits until it fades out before scrolling.
- **Custom Popups:** If your site has a custom modal button (e.g. `"Enter Experience"` or `"Start Tour"`), add its regex to `popupButtonTexts`.
- **Sticky Scroll Sections:** For sticky/scrubbed sections (like a card stack), add 2–3 waypoints inside that container (`getTop('stack') + vh * 0.35`, `getTop('stack') + vh * 0.7`) so every card is recorded cleanly with a 1-second pause.
