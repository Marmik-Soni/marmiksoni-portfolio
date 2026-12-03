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
import { gsap, ScrollTrigger } from '@/lib/gsap';
import { PAGE_SWIPE, prefersReducedMotion, TRANSITION_CLASS } from '@/lib/motion';
import styles from './PageTransition.module.css';

/**
 * Page transition: the same masked window, twice.
 *
 *  1. The window opens onto a panel that shows the name of where you are going
 *     ("About", "Work", a project's title). The name rises into it.
 *  2. The window opens again, this time onto the new page.
 *
 * The window is one CSS animation ("Page transition" in globals.css): a small
 * rounded window at the bottom centre of the screen that rises and grows to fill
 * it while what is behind it dims. The browser's View Transitions API runs it,
 * keeping both pages on screen and leaving no transform behind. So the two
 * phases are two View Transitions with the very same animation: only what is
 * inside the window differs. Without the API (or with reduced motion) the page
 * simply changes.
 *
 * The back/forward buttons are plain navigation too.
 */
type Navigate = (href: string, label?: string, covered?: () => void) => void;

const NavigateContext = createContext<Navigate | null>(null);

/** Never leave the screen frozen if a route is slow to arrive. */
const ARRIVAL_TIMEOUT = 3000;

/** The name shown on the panel when a link gives none: "/about" is "About". */
function pageName(pathname: string): string {
  if (pathname === '/') return 'Home';
  const first = pathname.split('/').filter(Boolean)[0] ?? '';
  return first.charAt(0).toUpperCase() + first.slice(1).replace(/-/g, ' ');
}

interface Running {
  href: string;
  /** Drops whatever is on screen so another link can take over at once. */
  cancel: () => void;
}

export function PageTransitionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const panelRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLSpanElement>(null);
  const arrive = useRef<(() => void) | null>(null);
  const running = useRef<Running | null>(null);

  // Runs once the new route is in the DOM, after its own effects.
  useLayoutEffect(() => {
    arrive.current?.();
  }, [pathname]);

  const navigate = useCallback<Navigate>(
    (href, label, covered) => {
      if (running.current) {
        if (running.current.href === href) return; // double click
        // Another link: never swallow a click. Drop the animation and go.
        running.current.cancel();
        covered?.();
        router.push(href);
        return;
      }

      const url = new URL(href, window.location.href);
      const panel = panelRef.current;
      const name = nameRef.current;
      if (
        !panel ||
        !name ||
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
      let rise: gsap.core.Timeline | null = null;
      let transition: ViewTransition | null = null;
      let done = false;

      const hidePanel = () => {
        rise?.kill();
        gsap.set(name, { clearProps: 'all' });
        panel.removeAttribute('data-active');
      };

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
          hidePanel();
          cleanUp();
        },
      };

      const play = async () => {
        // The window's CSS only applies while this class is on <html>. It also
        // tells the new page's text to wait for the window (TRANSITION_REVEAL_DELAY).
        root.classList.add(TRANSITION_CLASS);

        // Swipe 1: the window opens onto the panel. The browser photographs the
        // old page now and the panel as soon as this callback is done.
        const first = document.startViewTransition(() => {
          // Skipping a transition still runs this a moment later: if another link
          // has taken over by then, the panel must stay down.
          if (done) return;
          name.textContent = label ?? pageName(url.pathname);
          gsap.set(name, { yPercent: 110 });
          panel.setAttribute('data-active', '');
          // The panel now covers the screen, so whatever was on top of the page
          // (the phone menu) can go without the old snapshot ever missing it.
          // flushSync so React has updated the DOM before the browser looks.
          if (covered) flushSync(covered);
        });
        transition = first;

        // The name rises as the window nears full size, then rests so it can be read.
        let named: Promise<void>;
        try {
          await first.ready;
          named = new Promise<void>((resolve) => {
            rise = gsap
              .timeline({ onComplete: resolve })
              .to(
                name,
                {
                  yPercent: 0,
                  duration: PAGE_SWIPE.name.duration,
                  ease: PAGE_SWIPE.name.ease,
                },
                PAGE_SWIPE.name.start
              )
              .to({}, { duration: PAGE_SWIPE.hold });
          });
        } catch {
          // The browser skipped the animation (for example the tab was hidden), or
          // another link took over. If not cancelled the panel is still up: show
          // the name and carry on.
          if (!done) gsap.set(name, { yPercent: 0 });
          named = Promise.resolve();
        }
        await Promise.all([first.finished.catch(() => {}), named]);
        if (done) return; // another link took over

        // Swipe 2: the same window, now onto the new page. The panel is hidden
        // before the browser photographs the new state.
        const second = document.startViewTransition(async () => {
          if (done) return; // cancelled before it ran: the other link navigates
          await go();
          hidePanel();
        });
        transition = second;
        // A skipped animation is not an error: the page still changes.
        second.ready.catch(() => {});
        await second.finished.catch(() => {});
        cleanUp();
      };

      void play();
    },
    [router]
  );

  return (
    <NavigateContext.Provider value={navigate}>
      {children}
      {/* The panel swipe 1 opens onto. Outside the page wrapper (see
          PageTransition.module.css). */}
      <div ref={panelRef} className={styles.panel} aria-hidden="true">
        <div className={styles.mask}>
          <span ref={nameRef} className={styles.name} />
        </div>
      </div>
    </NavigateContext.Provider>
  );
}

/** next/link that changes page with the transition. `label` is the name shown on
 *  the panel; without it the page's name comes from its address. `onCovered`
 *  runs once the transition's panel hides the screen (or at once when the page
 *  simply changes): for things that sit on top of the page and must go. */
export function TransitionLink({
  href,
  label,
  onNavigate,
  onCovered,
  ...props
}: ComponentProps<typeof Link> & { href: string; label?: string; onCovered?: () => void }) {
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
        navigate(href, label, onCovered);
      }}
    />
  );
}
