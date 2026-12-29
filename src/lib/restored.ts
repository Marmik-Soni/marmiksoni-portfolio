let restored = false;

if (typeof window !== 'undefined') {
  // Before Next.js hears of it: the page it brings back mounts after this.
  window.addEventListener('popstate', () => (restored = true), { capture: true });
}

/**
 * True for a page the visitor came back to with the browser's back or forward button. They
 * have seen it, so its text and pictures are simply there and do not arrive again. Ask when
 * the component mounts.
 */
export function wasRestored(): boolean {
  return restored;
}

/** A link was followed: the next page is a new one. */
export function forgetRestored() {
  restored = false;
}
