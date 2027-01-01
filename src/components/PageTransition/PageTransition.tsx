'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { jumpTo } from '@/components/providers/SmoothScrollProvider';
import { ScrollTrigger } from '@/lib/gsap';
import { FROM_MENU_CLASS, prefersReducedMotion, TRANSITION_CLASS } from '@/lib/motion';
import { endOpening } from '@/lib/opening';
import { closeGate } from '@/lib/pageGate';
import { forgetRestored } from '@/lib/restored';
import { arriveAtEntry, keepScrollPositions, leaveEntry } from '@/lib/scrollMemory';
import { finishTap, tapIn, tapLeft } from '@/lib/tap';

/**
 * Page transition: one masked window, once.
 *
 * Load first, animate after. A pressed link asks for the new page and nothing else happens:
 * the page on screen stays alive (it scrolls, it answers clicks) until the new one is
 * completely ready behind a gate (`lib/pageGate.ts`). Only then does the screen change, so
 * the network never holds an animation, or the browser's drawing, up.
 *
 * The window is a CSS animation (styles/transition.css): the new page is cut to a small
 * rounded window at the bottom centre of the screen that rises and grows to fill it while the
 * old page stays still and dims behind it. The browser's View Transitions API runs it, keeping
 * both pages on screen and leaving no transform behind. Without the API (or with reduced
 * motion) the page simply changes.
 *
 * The browser's back and forward buttons play it too (the owner, 2026-12-29), onto the page as
 * it was left: at the same place (`lib/scrollMemory.ts`), its text and pictures simply there
 * (`lib/restored.ts`). A swipe back on a phone has the browser's own animation, so ours does
 * not play after it.
 */
type Navigate = (href: string, link: HTMLElement, options: Options) => void;

interface Options {
  /** Runs once the new page replaces the old one: for what sits on top of the page. */
  covered?: () => void;
  /** The pill that was pressed, finished as the old page is photographed. */
  pill?: HTMLElement;
}

/** One page change, whatever asked for it. */
interface Change {
  /** The address it goes to, whole. */
  url: URL;
  /** False: the page simply changes. */
  animate?: boolean;
  /** Where the new page is shown from, if not from its top (or its #section). */
  scrollTo?: number;
  link?: HTMLElement;
  /** Asks the router for the page. Back and forward: the browser already has. */
  go?: () => void;
}

const NavigateContext = createContext<Navigate | null>(null);

/** The new page is loaded when its gate opens, so it is on screen in a moment. If something
 *  goes wrong, never hold the screen longer than this (ms). */
const PLACE_TIMEOUT = 1000;

interface Running {
  href: string;
  /** Drops whatever is on screen so another link can take over at once. */
  cancel: () => void;
  /** The new page (this path) is in the DOM. */
  arrived: (pathname: string) => void;
  /** The animation, while it plays. */
  transition: ViewTransition | null;
}

export function PageTransitionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const running = useRef<Running | null>(null);
  const pathname = usePathname();

  /** The page on screen. The address is ahead of it while Back or Forward loads. */
  const shown = useRef(pathname);

  // Runs once the new route is in the DOM, after its own effects.
  useLayoutEffect(() => {
    shown.current = pathname;
    arriveAtEntry();
    running.current?.arrived(pathname);
  }, [pathname]);

  useEffect(() => keepScrollPositions(jumpTo), []);

  useClicksDuringTransition(running);

  const change = useCallback(
    ({ url, animate = true, scrollTo, link, go, covered, pill }: Change & Options) => {
      const root = document.documentElement;
      let done = false;
      let inPlace = false;
      let resolvePlaced = () => {};
      const placed = new Promise<void>((resolve) => (resolvePlaced = resolve));

      const cleanUp = () => {
        if (done) return;
        done = true;
        link?.removeAttribute('aria-busy');
        root.classList.remove(TRANSITION_CLASS, FROM_MENU_CLASS);
        if (running.current === me) running.current = null;
        resolvePlaced();
      };

      // Position the new page before the browser captures it.
      const place = () => {
        const target = url.hash
          ? document.getElementById(decodeURIComponent(url.hash.slice(1)))
          : null;
        jumpTo(scrollTo ?? target ?? 0);
      };

      /** The new page, loaded, takes the old one's place. */
      const show = () => {
        // What sits on top of the old page (the phone menu) goes with it: it is already in the
        // photograph, so the window opens over the screen the visitor was looking at. flushSync
        // so it is out of the DOM before the browser takes its second picture.
        if (covered) flushSync(covered);
        endOpening();
        gate.open();
        return placed;
      };

      /** Everything is here: photograph the old page and open the window on the new one. */
      const play = () => {
        if (done || inPlace) return;
        link?.removeAttribute('aria-busy');

        if (
          !animate ||
          typeof document.startViewTransition !== 'function' ||
          document.visibilityState === 'hidden' ||
          prefersReducedMotion()
        ) {
          void show();
          return;
        }

        // The page is here before the tap has been seen: only for what is left of it (tap.ts).
        const left = pill ? tapLeft(pill) : 0;
        if (left > 0) {
          window.setTimeout(play, left);
          return;
        }
        if (pill) finishTap(pill);
        // The window's CSS only applies while this class is on <html>. It also
        // tells the new page's text to wait for the window (TRANSITION_REVEAL_DELAY).
        root.classList.add(TRANSITION_CLASS);
        if (covered) root.classList.add(FROM_MENU_CLASS);

        const transition = document.startViewTransition(async () => {
          // Skipping a transition still runs this a moment later: if another link has taken
          // over by then, that link navigates and this one must not.
          if (done) return;
          const timeout = window.setTimeout(resolvePlaced, PLACE_TIMEOUT);
          await show();
          window.clearTimeout(timeout);
        });
        me.transition = transition;
        // A skipped animation is not an error: the page still changes.
        transition.ready.catch(() => {});
        void transition.finished
          .catch(() => {})
          .then(() => {
            const current = !done;
            cleanUp();
            if (current) ScrollTrigger.refresh();
          });
      };

      const me: Running = {
        href: url.href,
        transition: null,
        cancel: () => {
          me.transition?.skipTransition();
          cleanUp();
        },
        arrived: (current) => {
          if (done || current !== url.pathname) return;
          inPlace = true;
          const finish = () => {
            resolvePlaced();
            // Nothing is playing: this was the whole change.
            if (!me.transition) cleanUp();
          };
          try {
            place();
            finish();
          } catch {
            // GSAP can throw while it measures a page whose scroll triggers were created a
            // moment ago ("Cannot read properties of undefined (reading 'end')"), if one of
            // those (once-only) triggers is already in view and removes itself mid-loop. A
            // moment later every trigger is set up and the same call is safe. If it still
            // fails the new page is shown where it is rather than the screen being stuck. A
            // timer and not requestAnimationFrame: no frame comes while the browser waits for
            // the transition's second picture. Seen on a touch screen's first tap into a
            // case study.
            window.setTimeout(() => {
              if (done) return;
              try {
                place();
              } catch {
                window.scrollTo(0, scrollTo ?? 0);
              }
              finish();
            }, 60);
          }
        },
      };
      running.current = me;

      // Seen only if the page takes a moment (`a[aria-busy]`, styles/transition.css).
      link?.setAttribute('aria-busy', 'true');
      const gate = closeGate(url.pathname, play);
      go?.();
    },
    []
  );

  const navigate = useCallback<Navigate>(
    (href, link, options) => {
      const url = new URL(href, window.location.href);
      if (running.current?.href === url.href) return; // double click
      // Another link: the last press wins. Drop what is loading or playing.
      running.current?.cancel();
      forgetRestored();

      if (url.pathname === shown.current) {
        options.covered?.();
        router.push(href);
        return;
      }
      change({ url, link, go: () => router.push(href, { scroll: false }), ...options });
    },
    [router, change]
  );

  // The browser's back and forward buttons.
  useEffect(() => {
    const onPopState = (event: PopStateEvent) => {
      // Whatever is loading or playing: this is where the visitor is going now.
      running.current?.cancel();
      // An address typed by hand (#section): the browser's own business.
      if (!event.state?.__NA) return;

      const url = new URL(window.location.href);
      const y = leaveEntry(event.state);
      if (url.pathname === shown.current) {
        // Another place on the same page.
        arriveAtEntry();
        const section = document.getElementById(decodeURIComponent(url.hash.slice(1)));
        jumpTo(y ?? section ?? 0);
        return;
      }
      // A browser too old to say whether it animated the swipe itself: assume it did where
      // there are fingers.
      const animated =
        event.hasUAVisualTransition ?? window.matchMedia('(pointer: coarse)').matches;
      change({ url, scrollTo: y, animate: !animated });
    };
    // Before Next.js hears of it, so the gate is closed when it renders the page.
    window.addEventListener('popstate', onPopState, { capture: true });
    return () => window.removeEventListener('popstate', onPopState, { capture: true });
  }, [change]);

  return <NavigateContext.Provider value={navigate}>{children}</NavigateContext.Provider>;
}

/**
 * While the window opens the browser shows pictures of the two pages, and a click lands on
 * neither: it goes to <html> and would be lost. So the first click that lands on something
 * ends the animation, and is given to whatever is really there. The page is already the new
 * one, so that is what the visitor pressed.
 */
function useClicksDuringTransition(running: { current: Running | null }) {
  useEffect(() => {
    const root = document.documentElement;
    /** Pressed during the animation: the click may come a moment after its end. */
    let pressed = false;

    const onPointerDown = (event: PointerEvent) => {
      pressed = event.target === root && Boolean(running.current?.transition);
    };

    const onClick = async (event: MouseEvent) => {
      const transition = running.current?.transition;
      if (event.target !== root || !(transition || pressed)) return;
      pressed = false;
      event.stopPropagation();

      const { clientX: x, clientY: y } = event;
      if (transition) {
        // A click on nothing leaves the animation alone.
        const near = [...document.querySelectorAll(PRESSABLE)].some((el) => {
          const box = el.getBoundingClientRect();
          return x >= box.left && x <= box.right && y >= box.top && y <= box.bottom;
        });
        if (!near) return;
        transition.skipTransition();
        await transition.finished.catch(() => {});
      }

      const hit = document.elementFromPoint(x, y);
      if (!hit || hit === root) return;
      hit.closest<HTMLElement>('input, textarea, select')?.focus();
      hit.dispatchEvent(new MouseEvent('click', event));
    };

    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('click', onClick, true);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('click', onClick, true);
    };
  }, [running]);
}

const PRESSABLE = 'a[href], button, input, textarea, select, label';

/** next/link that changes page with the transition. `onCovered` runs once the new page
 *  replaces the old one: for things that sit on top of the page and must go.
 *  `settle`: a pill. Whatever it was doing (a hover's sweep, a tap's way in, lib/tap.ts) is put
 *  at its end the moment the old page is photographed, so the picture holds a finished pill and
 *  not a blob. A tap is always seen first: the page loads meanwhile. */
export function TransitionLink({
  href,
  onNavigate,
  onCovered,
  onClick,
  settle = false,
  ...props
}: ComponentProps<typeof Link> & { href: string; onCovered?: () => void; settle?: boolean }) {
  const navigate = useContext(NavigateContext);
  const pressed = useRef<HTMLElement | null>(null);

  return (
    <Link
      {...props}
      data-tap={settle ? '' : undefined}
      href={href}
      onClick={(event) => {
        onClick?.(event);
        pressed.current = event.currentTarget;
        const plain =
          event.button === 0 && !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
        if (settle && plain && !event.defaultPrevented) tapIn(event);
      }}
      // Fires only for real in-app navigations, so Ctrl/Cmd+click still opens
      // a new tab as normal.
      onNavigate={(event) => {
        onNavigate?.(event);
        const link = pressed.current;
        if (!navigate || !link) return;
        event.preventDefault();
        navigate(href, link, {
          covered: onCovered,
          pill: settle ? link : undefined,
        });
      }}
    />
  );
}
