import { FONT_WAIT } from '@/lib/motion';

/** The site's four faces (globals.css), written as `document.fonts.load` wants them. */
const FACES = ['400 1em Trap', '500 1em Trap', '400 1em Satoshi', '500 1em Satoshi'];

let ready: Promise<void> | null = null;

/**
 * Resolves when the site's fonts are loaded, so text is split and measured in its own
 * typeface and not in the fallback one. Text that is measured too early moves when the
 * real font arrives: the lines break somewhere else, the blocks change height and
 * everything below them shifts, a second or two after the page opened.
 *
 * `document.fonts.load` asks for each face outright, so it does not matter whether the
 * page has laid out any text in it yet (`document.fonts.ready` resolves at once if
 * nothing has asked for a font). Once the fonts are in, every later call resolves in a
 * microtask, so a page change never waits.
 *
 * It never waits for ever: a font that does not come (offline, blocked) must not keep
 * the text hidden, so after `FONT_WAIT` it resolves anyway and the text is revealed in
 * the fallback (the split still re-splits if the font turns up later, see `Reveal`).
 */
export function fontsReady(): Promise<void> {
  if (ready) return ready;
  if (typeof document === 'undefined' || !document.fonts) return (ready = Promise.resolve());

  let timer = 0;
  const loaded = Promise.all(FACES.map((face) => document.fonts.load(face))).then(
    () => window.clearTimeout(timer),
    () => window.clearTimeout(timer)
  );
  const limit = new Promise<void>((resolve) => {
    // Counted from when the page opened, so a slow start leaves less to wait.
    const wait = Math.max(FONT_WAIT.least, FONT_WAIT.until - performance.now());
    timer = window.setTimeout(resolve, wait);
  });
  return (ready = Promise.race([loaded, limit]));
}
