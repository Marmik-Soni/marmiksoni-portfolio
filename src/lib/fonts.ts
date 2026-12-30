import { FONT_WAIT } from '@/lib/motion';
import { opened } from '@/lib/opening';

/** `useGSAP`'s second argument (its type is not exported by @gsap/react). */
type ContextSafe = (run: () => void) => () => void;

/** The site's four faces (globals.css), written as `document.fonts.load` wants them. */
const FACES = ['400 1em Trap', '500 1em Trap', '400 1em Satoshi', '500 1em Satoshi'];

let loading: Promise<void> | null = null;
let loaded = false;

/**
 * Resolves once the site's fonts are really loaded (or failed to load), however long that
 * takes. `document.fonts.load` asks for each face outright, so it does not matter whether
 * the page has laid out any text in it yet (`document.fonts.ready` resolves at once if
 * nothing has asked for a font).
 */
export function fontsLoaded(): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return Promise.resolve();
  loading ??= Promise.all(FACES.map((face) => document.fonts.load(face))).then(
    () => void (loaded = true),
    () => void (loaded = true)
  );
  return loading;
}

/**
 * Resolves when the site's fonts are loaded, so text is split and measured in its own
 * typeface and not in the fallback one. Text that is measured too early moves when the
 * real font arrives: the lines break somewhere else, the blocks change height and
 * everything below them shifts, a second or two after the page opened.
 *
 * It never waits for ever: a font that does not come (offline, blocked) must not keep the
 * text hidden, so after `FONT_WAIT` it resolves anyway and the text is revealed in the
 * fallback (the split still re-splits if the font turns up later, see `Reveal`). The limit
 * is per call, so a page opened while a slow font is still on its way waits for it too.
 * Once the fonts are in, it resolves in a microtask, so a page change never waits.
 */
export function fontsReady(): Promise<void> {
  const fonts = fontsLoaded();
  if (loaded) return fonts;

  return new Promise<void>((resolve) => {
    // Counted from when the page opened, so a slow start leaves less to wait.
    const wait = Math.max(FONT_WAIT.least, FONT_WAIT.until - performance.now());
    const timer = window.setTimeout(resolve, wait);
    void fonts.then(() => {
      window.clearTimeout(timer);
      resolve();
    });
  });
}

/**
 * For a `useGSAP` callback whose animation must not start before the fonts are in (text,
 * and anything timed to arrive with text): runs `start` once `fontsReady` resolves and the
 * opening, if there is one, lets the page in (`opened`), inside
 * the component's GSAP context (`contextSafe`), so what it makes is cleaned up with the
 * component. Return what it returns from the callback: it cancels `start` if the component
 * leaves first.
 */
export function afterFonts(contextSafe: ContextSafe | undefined, start: () => void) {
  let gone = false;
  const run = () => {
    if (!gone) start();
  };
  void fontsReady()
    .then(opened)
    .then(contextSafe ? contextSafe(run) : run);
  return () => {
    gone = true;
  };
}
