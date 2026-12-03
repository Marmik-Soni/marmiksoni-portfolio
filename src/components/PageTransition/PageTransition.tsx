'use client';

import {
  createContext,
  useCallback,
  useContext,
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
import { prefersReducedMotion, TRANSITION_CLASS } from '@/lib/motion';

/**
 * Page transition: one masked window, once.
 *
 * The window is a CSS animation ("Page transition" in globals.css): the new page
 * is cut to a small rounded window at the bottom centre of the screen that rises
 * and grows to fill it while the old page stays still and dims behind it. The
 * browser's View Transitions API runs it, keeping both pages on screen and
 * leaving no transform behind. Without the API (or with reduced motion) the page
 * simply changes.
 *
 * The back/forward buttons are plain navigation too.
 */
type Navigate = (href: string, covered?: () => void) => void;

const NavigateContext = createContext<Navigate | null>(null);

/** Never leave the screen frozen if a route is slow to arrive. */
const ARRIVAL_TIMEOUT = 3000;

interface Running {
  href: string;
  /** Drops whatever is on screen so another link can take over at once. */
  cancel: () => void;
}

export function PageTransitionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const arrive = useRef<(() => void) | null>(null);
  const running = useRef<Running | null>(null);
  const pathname = usePathname();

  // Runs once the new route is in the DOM, after its own effects.
  useLayoutEffect(() => {
    arrive.current?.();
  }, [pathname]);

  const navigate = useCallback<Navigate>(
    (href, covered) => {
      if (running.current) {
        if (running.current.href === href) return; // double click
        // Another link: never swallow a click. Drop the animation and go.
        running.current.cancel();
        covered?.();
        router.push(href);
        return;
      }

      const url = new URL(href, window.location.href);
      if (
        typeof document.startViewTransition !== 'function' ||
        url.pathname === window.location.pathname ||
        document.visibilityState === 'hidden' ||
        prefersReducedMotion()
      ) {
        covered?.();
        router.push(href);
        return;
      }

      const root = document.documentElement;
      let transition: ViewTransition | null = null;
      let done = false;

      const cleanUp = () => {
        if (done) return;
        done = true;
        root.classList.remove(TRANSITION_CLASS);
        running.current = null;
        arrive.current = null;
        ScrollTrigger.refresh();
      };

      /** Changes route and resolves once the new page is in place and scrolled. */
      const go = () =>
        new Promise<void>((resolve) => {
          // Position the new page before the browser captures it.
          const place = () => {
            const target = url.hash
              ? document.getElementById(decodeURIComponent(url.hash.slice(1)))
              : null;
            jumpTo(target ?? 0);
          };

          const finish = () => {
            window.clearTimeout(timeout);
            arrive.current = null;
            if (done) {
              // Cancelled while waiting for the route: leave the scroll alone.
              resolve();
              return;
            }
            try {
              place();
              resolve();
            } catch {
              // GSAP can throw while it measures a page whose scroll triggers were
              // created a moment ago, if one of those (once-only) triggers is
              // already in view and removes itself mid-loop. One frame later every
              // trigger is set up and the same call is safe. If it still fails the
              // new page is shown where it is rather than the screen being stuck.
              requestAnimationFrame(() => {
                try {
                  place();
                } catch {
                  window.scrollTo(0, 0);
                }
                resolve();
              });
            }
          };
          const timeout = window.setTimeout(finish, ARRIVAL_TIMEOUT);
          arrive.current = finish;
          router.push(href, { scroll: false });
        });

      running.current = {
        href,
        cancel: () => {
          transition?.skipTransition();
          cleanUp();
        },
      };

      const play = async () => {
        // The window's CSS only applies while this class is on <html>. It also
        // tells the new page's text to wait for the window (TRANSITION_REVEAL_DELAY).
        root.classList.add(TRANSITION_CLASS);

        // The browser photographs the old page now and the new one once this
        // callback is done.
        transition = document.startViewTransition(async () => {
          // Skipping a transition still runs this a moment later: if another link
          // has taken over by then, that link navigates and this one must not.
          if (done) return;
          // The old page is already photographed, so whatever sits on top of it
          // (the phone menu) can go now: the window opens over the screen the
          // visitor was looking at, menu and all. flushSync so React has updated
          // the DOM before the browser takes its second snapshot.
          if (covered) flushSync(covered);
          await go();
        });
        // A skipped animation is not an error: the page still changes.
        transition.ready.catch(() => {});
        await transition.finished.catch(() => {});
        cleanUp();
      };

      void play();
    },
    [router]
  );

  return <NavigateContext.Provider value={navigate}>{children}</NavigateContext.Provider>;
}

/** next/link that changes page with the transition. `onCovered` runs once the
 *  new page replaces the old one under the transition (or at once when the page
 *  simply changes): for things that sit on top of the page and must go. */
export function TransitionLink({
  href,
  onNavigate,
  onCovered,
  ...props
}: ComponentProps<typeof Link> & { href: string; onCovered?: () => void }) {
  const navigate = useContext(NavigateContext);

  return (
    <Link
      {...props}
      href={href}
      // Fires only for real in-app navigations, so Ctrl/Cmd+click still opens
      // a new tab as normal.
      onNavigate={(event) => {
        onNavigate?.(event);
        if (!navigate) return;
        event.preventDefault();
        navigate(href, onCovered);
      }}
    />
  );
}
