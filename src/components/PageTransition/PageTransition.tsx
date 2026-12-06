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
import { PILL, prefersReducedMotion, TRANSITION_CLASS } from '@/lib/motion';
import { finishTap, tapIn } from '@/lib/tap';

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
type Navigate = (
  href: string,
  covered?: () => void,
  lead?: number,
  /** Runs just before the old page is photographed (after `lead`). */
  beforePhoto?: () => void
) => void;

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
    (href, covered, lead = 0, beforePhoto) => {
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
              // created a moment ago ("Cannot read properties of undefined (reading
              // 'end')"), if one of those (once-only) triggers is already in view and
              // removes itself mid-loop. A moment later every trigger is set up and the
              // same call is safe. If it still fails the new page is shown where it is
              // rather than the screen being stuck. A timer and not requestAnimationFrame:
              // while this callback is pending the browser holds back rendering, so no frame
              // comes until it gives up (4s, "DOM update timed out") and the transition is
              // thrown away. Seen on a touch screen's first tap into a case study.
              window.setTimeout(() => {
                try {
                  place();
                } catch {
                  window.scrollTo(0, 0);
                }
                resolve();
              }, 60);
            }
          };
          const timeout = window.setTimeout(finish, ARRIVAL_TIMEOUT);
          arrive.current = finish;
          router.push(href, { scroll: false });
        });

      let wait: number | undefined;

      running.current = {
        href,
        cancel: () => {
          window.clearTimeout(wait);
          transition?.skipTransition();
          cleanUp();
        },
      };

      const play = async () => {
        if (done) return;
        beforePhoto?.();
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

      // `lead`: the link that was pressed (a pill) is still going back to rest, and the
      // browser is about to photograph the old page, so the transition waits for it. The
      // link counts as running meanwhile (a second press is a double click), and another
      // link cancels the wait like it cancels the animation.
      if (lead > 0) wait = window.setTimeout(() => void play(), lead);
      else void play();
    },
    [router]
  );

  return <NavigateContext.Provider value={navigate}>{children}</NavigateContext.Provider>;
}

/**
 * A pill that has been pressed lets go: `data-leaving` makes its CSS stop treating it as
 * hovered or focused, so it plays back to rest (pill.module.css). It may be hovered
 * again when the pointer leaves, or after `PILL.release` ms if the page did not change.
 */
function letGo(element: HTMLElement) {
  element.setAttribute('data-leaving', '');
  const clear = () => {
    window.clearTimeout(timer);
    element.removeEventListener('pointerleave', clear);
    element.removeAttribute('data-leaving');
  };
  const timer = window.setTimeout(clear, PILL.release);
  element.addEventListener('pointerleave', clear);
}

/** next/link that changes page with the transition. `onCovered` runs once the
 *  new page replaces the old one under the transition (or at once when the page
 *  simply changes): for things that sit on top of the page and must go.
 *  `settle`: a pill. With a mouse it plays back to rest when pressed, and the transition
 *  waits for it (`PILL.settle`), so the old page is photographed with the pill at rest. With
 *  a finger there is no hover to play back from: the pill plays its way in, one way
 *  (`tapIn`, lib/tap.ts), and the transition waits for that (`PILL.tap`) instead. */
export function TransitionLink({
  href,
  onNavigate,
  onCovered,
  onClick,
  settle = false,
  ...props
}: ComponentProps<typeof Link> & { href: string; onCovered?: () => void; settle?: boolean }) {
  const navigate = useContext(NavigateContext);
  const tapped = useRef<HTMLElement | null>(null);

  return (
    <Link
      {...props}
      href={href}
      onClick={(event) => {
        onClick?.(event);
        const plain =
          event.button === 0 && !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
        tapped.current = null;
        if (settle && plain && !event.defaultPrevented) {
          // A finger plays the pill's way in and holds it (nothing to hover out of); a mouse
          // lets go and the pill plays back to rest.
          if (tapIn(event)) tapped.current = event.currentTarget;
          else letGo(event.currentTarget);
        }
      }}
      // Fires only for real in-app navigations, so Ctrl/Cmd+click still opens
      // a new tab as normal.
      onNavigate={(event) => {
        onNavigate?.(event);
        if (!navigate) return;
        event.preventDefault();
        const pill = tapped.current;
        navigate(
          href,
          onCovered,
          settle ? (pill ? PILL.tap : PILL.settle) : 0,
          pill ? () => finishTap(pill) : undefined
        );
      }}
    />
  );
}
