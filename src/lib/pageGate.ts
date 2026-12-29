/**
 * Holds a new page back until the screen is ready for it, so a page change loads first and
 * animates after (`PageTransition`, docs/TEXT_REVEAL.md "Page transition").
 *
 * Every page ends in `<PageReady />`. While a page change is on its way, that component
 * suspends in the page being opened. It can only be rendered once the page's data is here, so
 * reaching it means "loaded"; and because Next.js changes route in a React transition, a page
 * that suspends leaves the old one on screen, alive, until the gate opens.
 */
export interface Gate {
  /** The page it holds back. The page on screen may render again meanwhile, and must not wait. */
  pathname: string;
  promise: Promise<void>;
  /** The page is loaded and waiting. Safe to call on every render. */
  reached: () => void;
  open: () => void;
}

let current: Gate | null = null;

export function closeGate(pathname: string, onReached: () => void): Gate {
  let release = () => {};
  let reached = false;

  const gate: Gate = {
    pathname,
    promise: new Promise<void>((resolve) => (release = resolve)),
    reached: () => {
      if (reached) return;
      reached = true;
      // Not during React's render, which is where this is called from.
      window.setTimeout(onReached, 0);
    },
    open: () => {
      if (current === gate) current = null;
      release();
    },
  };
  current = gate;
  return gate;
}

/** The gate in front of this page, if there is one. */
export function gateFor(pathname: string): Gate | null {
  return current?.pathname === pathname ? current : null;
}
