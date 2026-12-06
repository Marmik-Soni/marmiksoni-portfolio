/**
 * The fluid scale `--p` for a page this wide: 0 at 320px, 1 at 2560px, along one cubic
 * bezier curve (docs/BEZIER_FLUID_SCALING.md). Every size on the site is
 * `calc(min + (max - min) * var(--p))`.
 *
 * The one copy of the curve. It runs in two places: inlined into the script in
 * layout.tsx, which sets `--p` before the page is first drawn (no jump in size), and in
 * `useFluidScale`, which keeps it right as the window is resized.
 *
 * Because its source text is inlined into that script, it must stay self-contained:
 * everything it needs is inside it (no imports, no module constants, no helpers from
 * outside), and nothing in it may need the build to rewrite it.
 */
export function fluidScale(width: number): number {
  const MIN_W = 320;
  const MAX_W = 2560;
  const X1 = 0.35;
  const Y1 = 0.15;
  const X2 = 0.65;
  const Y2 = 0.85;

  const bez = (t: number, a: number, b: number) => {
    const u = 1 - t;
    return 3 * u * u * t * a + 3 * u * t * t * b + t * t * t;
  };
  const slope = (t: number, a: number, b: number) => {
    const u = 1 - t;
    return 3 * u * u * a + 6 * u * t * (b - a) + 3 * t * t * (1 - b);
  };

  const x = (width - MIN_W) / (MAX_W - MIN_W);
  if (x <= 0) return 0;
  if (x >= 1) return 1;

  // Find the curve's t for this x (Newton's method, with bisection as the fallback),
  // then read its y.
  let t = x;
  for (let i = 0; i < 8; i++) {
    const error = bez(t, X1, X2) - x;
    if (Math.abs(error) < 1e-6) break;
    const s = slope(t, X1, X2);
    if (Math.abs(s) < 1e-6) break;
    t -= error / s;
  }
  if (!(t >= 0 && t <= 1) || Math.abs(bez(t, X1, X2) - x) > 1e-4) {
    let lo = 0;
    let hi = 1;
    t = x;
    for (let i = 0; i < 30; i++) {
      if (bez(t, X1, X2) < x) lo = t;
      else hi = t;
      t = (lo + hi) / 2;
    }
  }
  return bez(t, Y1, Y2);
}

/** Writes `--p` on <html> for the page's current width. */
export function applyFluidScale() {
  const root = document.documentElement;
  const width = root.clientWidth || window.innerWidth;
  root.style.setProperty('--p', fluidScale(width).toFixed(4));
}
