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
import { closeGate } from '@/lib/pageGate';
import { forgetRestored } from '@/lib/restored';
import { finishTap, tapIn } from '@/lib/tap';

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
 * The back/forward buttons are plain navigation too, and what they bring back is simply there
 * (`lib/restored.ts`).
 */
type Navigate = (href: string, link: HTMLElement, options: Options) => void;

interface Options {
  /** Runs once the new page replaces the old one: for what sits on top of the page. */
  covered?: () => void;
  /** Runs just before the old page is photographed. */
  beforePhoto?: () => void;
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

  // Runs once the new route is in the DOM, after its own effects.
  useLayoutEffect(() => {
    running.current?.arrived(pathname);
  }, [pathname]);

  useClicksDuringTransition(running);

  // Back or forward while a page is still loading: that is where the visitor is going now.
  useEffect(() => {
    const onPopState = () => running.current?.cancel();
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback<Navigate>(
    (href, link, { covered, beforePhoto }) => {
      if (running.current?.href === href) return; // double click
      // Another link: the last press wins. Drop what is loading or playing.
      running.current?.cancel();
      forgetRestored();

      const url = new URL(href, window.location.href);
      if (url.pathname === window.location.pathname) {
        covered?.();
        router.push(href);
        return;
      }

      const root = document.documentElement;
      let done = false;
      let inPlace = false;
      let resolvePlaced = () => {};
      const placed = new Promise<void>((resolve) => (resolvePlaced = resolve));

      const cleanUp = () => {
        if (done) return;
        done = true;
        link.removeAttribute('aria-busy');
        root.classList.remove(TRANSITION_CLASS, FROM_MENU_CLASS);
        if (running.current === me) running.current = null;
        resolvePlaced();
      };

      // Position the new page before the browser captures it.
      const place = () => {
        const target = url.hash
          ? document.getElementById(decodeURIComponent(url.hash.slice(1)))
          : null;
        jumpTo(target ?? 0);
      };

      /** The new page, loaded, takes the old one's place. */
      const show = () => {
        // What sits on top of the old page (the phone menu) goes with it: it is already in the
        // photograph, so the window opens over the screen the visitor was looking at. flushSync
        // so it is out of the DOM before the browser takes its second picture.
        if (covered) flushSync(covered);
        gate.open();
        return placed;
      };

      /** Everything is here: photograph the old page and open the window on the new one. */
      const play = () => {
        if (done || inPlace) return;
        link.removeAttribute('aria-busy');

        if (
          typeof document.startViewTransition !== 'function' ||
          document.visibilityState === 'hidden' ||
          prefersReducedMotion()
        ) {
          void show();
          return;
        }

        beforePhoto?.();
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
        href,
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
                window.scrollTo(0, 0);
              }
              finish();
            }, 60);
          }
        },
      };
      running.current = me;

      // Seen only if the page takes a moment (`a[aria-busy]`, styles/transition.css).
      link.setAttribute('aria-busy', 'true');
      const gate = closeGate(url.pathname, play);
      router.push(href, { scroll: false });
    },
    [router]
  );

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
 *  `settle`: a pill. It is never waited for: whatever it was doing (a hover's sweep, a tap's
 *  way in, `tapIn`, lib/tap.ts) is put at its end the moment the old page is photographed, so
 *  the picture holds a finished pill and not a blob. */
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
          beforePhoto: settle ? () => finishTap(link) : undefined,
        });
      }}
    />
  );
}
