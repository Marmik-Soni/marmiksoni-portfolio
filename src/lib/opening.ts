/**
 * The opening (styles/opening.css, docs/TEXT_REVEAL.md "The opening"): the name
 * opens out of its initials, then glides to its place in the header while the screen fades to the page.
 *
 * It is CSS from start to finish, so the site's scripts starting up cannot make it stutter and
 * a script that fails cannot leave the page covered. <html data-opening> says where it is:
 *   cover    the screen is covered; the page underneath waits
 *   arrive   the page is coming in, and is the visitor's
 *   done     over
 * Without the attribute it does not play. `data-opening-hold` beside it: not looked at yet.
 *
 * It plays each time the site is loaded, a reload included (the owner, 2026-12-30), and a reload
 * puts the visitor back where they were. Anywhere but at the top the header is not on screen, so
 * there is no place for the name to go: `data-opening-away` is on <html> too, and the name fades
 * out where it stands, over the place they were at (`OpeningAway`).
 */
const ARRIVED = 'opening-arrived';

/**
 * Decides if the opening plays, and keeps its stages. Its source is inlined in the page's head
 * (layout.tsx), so it must stay self-contained: no imports, no constants from outside.
 */
export function startOpening() {
  const root = document.documentElement;
  const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  // Back from another site is the way back to a page they have seen.
  if (entry?.type === 'back_forward') return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const away = () => root.setAttribute('data-opening-away', '');
  // The header's name can still be seen this far down (px), so that is the top too. A scroll back
  // up often stops a pixel or two short of it (the owner's recording, 2027-01-01).
  const top = 24;
  if (entry?.type === 'reload') {
    // Where they were, noted as the page was left (lib/scrollMemory.ts).
    try {
      const places = JSON.parse(sessionStorage.getItem('scroll-memory') ?? '[]');
      const place = new Map<string, number>(places).get(history.state?.marmikScroll);
      if (place && place > top) away();
    } catch {}
  } else if (location.hash && location.hash !== '#top') away();

  let timer = 0;
  const done = () => {
    arrive();
    root.setAttribute('data-opening', 'done');
    document.removeEventListener('animationstart', onStart);
    document.removeEventListener('scroll', onScroll);
  };
  const arrive = () => {
    if (root.getAttribute('data-opening') !== 'cover') return;
    root.setAttribute('data-opening', 'arrive');
    document.dispatchEvent(new Event('opening-arrived'));
  };
  const doneIn = (ms: number) => {
    clearTimeout(timer);
    timer = window.setTimeout(done, ms);
  };
  // The browser put them further down after all.
  const onScroll = () => {
    if (scrollY > top && root.getAttribute('data-opening') === 'cover') away();
  };
  const onStart = (event: AnimationEvent) => {
    if (event.animationName === 'opening-window') doneIn(6000);
    if (event.animationName !== 'opening-item' || root.dataset.opening !== 'cover') return;
    arrive();
    doneIn(1800); // the last of the first screen has come to rest
  };

  root.setAttribute('data-opening', 'cover');
  document.addEventListener('animationstart', onStart);
  document.addEventListener('scroll', onScroll);

  // Nobody is looking yet: a tab opened in the background, or an address the browser opens ahead
  // while it is still being typed. Nothing plays until the page is on screen (opening.css); it
  // used to, and was half over by then (the owner, 2027-01-01).
  const onLook = () => {
    if (document.hidden) return;
    document.removeEventListener('visibilitychange', onLook);
    root.removeAttribute('data-opening-hold');
    // A page that takes this long to draw is shown as it is.
    doneIn(5000);
  };
  if (document.hidden) root.setAttribute('data-opening-hold', '');
  document.addEventListener('visibilitychange', onLook);
  onLook();
}

/**
 * Ends the opening where it is: another page takes the screen before it has come to rest. Left
 * running it started again on that page, over what was already there, and was cut off half way
 * (the owner, 2027-01-01, from the contact page to the home page).
 */
export function endOpening() {
  const root = document.documentElement;
  if (!root.hasAttribute('data-opening')) return;
  const waiting = isCovered();
  root.setAttribute('data-opening', 'done');
  if (waiting) document.dispatchEvent(new Event(ARRIVED));
}

/** The screen is still covered by the opening. */
export function isCovered(): boolean {
  return document.documentElement.getAttribute('data-opening') === 'cover';
}

/** Resolves once the page is coming in: at once if there is no opening. */
export function opened(): Promise<void> {
  if (typeof document === 'undefined' || !isCovered()) return Promise.resolve();
  return new Promise((resolve) =>
    document.addEventListener(ARRIVED, () => resolve(), { once: true })
  );
}
