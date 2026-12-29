import { ScrollTrigger } from '@/lib/gsap';

/**
 * Where the visitor was on each page of the browser's history, so Back and Forward can put
 * them there again.
 *
 * The browser does this by itself, but at once: it would scroll the page that is still on
 * screen while the one behind it loads and the transition plays (`PageTransition`). So the
 * site does it instead, at the moment the page changes. Leaving the site and reloading are
 * still the browser's.
 */
const KEY = 'marmikScroll';
const STORE = 'scroll-memory';

const positions = new Map<string, number>();

const idOf = (state: unknown) => (state as Record<string, string> | null)?.[KEY];

/** The history entry the page on screen belongs to. */
let here: string | undefined;
/** Back was pressed: the browser is on the other entry already, the screen is not yet. */
let leaving = false;
/** Next.js rewrites the first entry's state as it starts, so its id is read before. */
let first: string | undefined;

if (typeof window !== 'undefined') first = idOf(window.history.state);

/** Gives the entry on screen an id if it has none, and notes where the page is. */
function remember() {
  const { state } = window.history;
  // Next.js only answers to entries it knows (`__NA`).
  if (!leaving && state?.__NA) {
    here = idOf(state) ?? first ?? `${Date.now()}-${Math.random()}`;
    first = undefined;
    if (idOf(state) !== here) window.history.replaceState({ ...state, [KEY]: here }, '');
  }
  if (here) positions.set(here, window.scrollY);
}

/** Back or forward was pressed. Returns where that page was left, if it is known. */
export function leaveEntry(state: unknown): number | undefined {
  leaving = true;
  remember();
  return positions.get(idOf(state) ?? '');
}

/** The page on screen is the one the browser's address says. */
export function arriveAtEntry() {
  leaving = false;
  remember();
}

/** Takes over from the browser. Returns the clean-up. */
export function keepScrollPositions(jumpTo: (y: number) => void): () => void {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORE) ?? '[]') as [string, number][];
    saved.forEach(([id, y]) => positions.has(id) || positions.set(id, y));
  } catch {
    // No storage: positions last as long as the page does.
  }

  // An entry left by Back or Forward and not by leaving the site: nobody restores it.
  const before = positions.get(first ?? '');
  if (before && window.history.scrollRestoration === 'manual' && !window.scrollY) jumpTo(before);

  // Through ScrollTrigger, which would otherwise set it back to "auto" when it measures.
  const mode = (value: 'auto' | 'manual') => ScrollTrigger.clearScrollMemory(value);
  const takeOver = () => mode('manual');
  const giveBack = () => {
    remember();
    mode('auto');
    try {
      sessionStorage.setItem(STORE, JSON.stringify([...positions].slice(-50)));
    } catch {}
  };

  // After the load, so a reload is put back by the browser first.
  if (document.readyState === 'complete') takeOver();
  else window.addEventListener('load', takeOver, { once: true });
  window.addEventListener('pageshow', takeOver);
  window.addEventListener('pagehide', giveBack);
  window.addEventListener('scroll', remember, { passive: true });
  return () => {
    window.removeEventListener('load', takeOver);
    window.removeEventListener('pageshow', takeOver);
    window.removeEventListener('pagehide', giveBack);
    window.removeEventListener('scroll', remember);
    mode('auto');
  };
}
