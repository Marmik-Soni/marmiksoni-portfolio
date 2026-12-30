export type Theme = 'light' | 'dark';

/** On <html> while the colours fade over (styles/theme-switch.css). */
const SWITCH_CLASS = 'theme-switch';

/** The switch that is playing. A new one takes over from it, from the colours on screen. */
let playing = 0;

/**
 * Changes the theme. The colours themselves (the tokens) fade over on <html>, on one clock,
 * and every part of the page takes them from there, so no part can be ahead of another
 * (styles/theme-switch.css). This only keeps the parts' own hover fades out of it.
 */
export function switchTheme(theme: Theme) {
  const root = document.documentElement;
  const me = ++playing;
  root.classList.add(SWITCH_CLASS);
  root.setAttribute('data-theme', theme);

  // Reading them starts them. None with reduced motion: then the colours have changed at once.
  const fades = root.getAnimations().map((fade) => fade.finished);
  void Promise.allSettled(fades).then(() => {
    if (me !== playing) return;
    // The last step is taken in while nothing else may fade towards it.
    void document.body.offsetHeight;
    root.classList.remove(SWITCH_CLASS);
  });
}
