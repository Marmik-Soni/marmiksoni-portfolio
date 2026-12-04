<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Strict Branching Strategy
- **`main` branch**: STRICTLY reserved for the public "Coming Soon" HTML site ONLY. NEVER merge Next.js code or any other changes into `main` without explicit, deliberate user authorization.
- **`staging` branch**: This is the active development branch for the Next.js portfolio (V1). All new features, Next.js migrations, and development work MUST happen here. DO NOT attempt to touch or merge to `main` until V1 is 100% complete and explicitly requested.

# Portfolio Development Rules & Best Practices

## 1. Images
- NEVER use standard `<img>` tags for static assets. Always use Next.js `<Image>` with static imports (e.g. `import myImg from '../../../public/...'`) so Next.js can automatically determine intrinsic dimensions, generate `placeholder="blur"`, and convert formats to WebP/AVIF.
- Ensure `next.config.ts` includes `images: { formats: ['image/avif', 'image/webp'] }` for optimal compression.

## 2. GSAP & CSS Transforms (Windows ClearType Bug)
- NEVER leave elements with inline `transform` styles after a GSAP animation finishes. On Windows Chrome/Edge, this forces the browser to keep the text in a GPU composite layer, destroying ClearType subpixel antialiasing and causing noticeably fuzzy/pixelated font rendering.
- Always add `onComplete: () => { el.style.transform = 'none' }` to GSAP animations to explicitly strip the inline transform when the element comes to rest. If relying on CSS for initial state (to avoid FOUC), do NOT use `clearProps: 'transform'` as it will cause the element to snap back to its hidden CSS state.
- Text reveals are meant to feel weightless: short drift plus a quick fade, long soft landing. The values live in `REVEAL` (`src/lib/motion.ts`); read `docs/TEXT_REVEAL.md` before changing them. Do not add far travel, blur or a hard mask edge, and do not lengthen the fade: a slow fade leaves text and photos pale and washed-out (a "whitewash flash", worst on the light theme).

## 3. Fonts
- Do NOT declare unused `@font-face` weights in CSS. Only declare the exact weights used (currently 400 and 500) to avoid unnecessary network polling.
- Do NOT use `<link rel="preload">` for fonts unless they are explicitly used on the critical rendering path.
- Always prefer `.woff2` format over `.otf` for better file compression and superior hinting on Windows displays.
- Two typefaces, both self-hosted in `public/fonts/` at weights 400 and 500 only. **Trap** (`--font`) is the primary: headlines, project and step titles, navigation, the big About paragraphs, the form's questions and answers. **Satoshi** (`--font-2`, from Fontshare) is the secondary, for supporting text: ledes, descriptions, captions, labels, chips, pills, the form's small text, the footer's small print. Before adding text, decide which of the two it is.
- Satoshi has different vertical measurements from Trap (ascent 1.01em, descent 0.24em, cap height 0.719em; Trap is 0.75, 0.25, 0.703). Text set in Satoshi that is also `.trim`med MUST carry the `sans` class (`className="... trim sans"`): it swaps Satoshi's measurements in so the trimmed edges stay exact. Put `sans` on the text itself, never on a wrapper that also holds Trap text (the measurements are inherited). Text that is not trimmed only needs `font-family: var(--font-2)`. If a font changes, re-measure with canvas `measureText` at 1000px (see `docs/FRAME_PLAN.md`, `.trim`).

## 4. CSS Animations & GPU Leaks
- Avoid using `will-change: transform` permanently in CSS (the one exception is the `.page` wrapper, which uses it on purpose: see section 7). It leads to GPU memory bloat and causes the same blurry rendering issues as lingering GSAP transforms. If needed, apply it dynamically and remove it after the animation.
- Clean up dead CSS: When tearing down complex layouts, audit and remove orphaned state classes, unused React state variables, and stale overrides.

## 5. Bezier Fluid Scaling Engine (`--p`)
- **Single Source of Truth**: Sizing across all viewport widths (320px to 2560px) is driven by a single unified cubic bezier curve `cubic-bezier(0.35, 0.15, 0.65, 0.85)` exposed as CSS custom property `--p` (ranging from 0.0 to 1.0).
- **Two In-Sync Implementation Files**: The bezier solver is intentionally implemented in exactly two places to eliminate FOUC (Flash of Unstyled Content):
  1. `src/app/layout.tsx` (inline `<script id="fluid-scale-init">` runs before React hydration).
  2. `src/hooks/useFluidScale.ts` (React hook tracking viewport resize after hydration).
  *Rule*: Any change to the mathematical constants (`MIN_W`, `MAX_W`, `X1`, `Y1`, `X2`, `Y2`) MUST be mirrored in both files identically.
- **Sizing via `--p` Token Math**: Font sizes, gaps, and margins are calculated using:
  `calc(min + (max - min) * var(--p))`
  Desktop values (at 1024px, `p ≈ 0.2656`) are mathematically calibrated to match exact design requirements.
- **No Hardcoded Sizing in Media Queries**: Never add hardcoded `font-size`, `margin`, or `gap` values inside `@media (max-width: 1024px)`. Media queries must ONLY be used for structural layout shifts (e.g. `grid-template-columns`, flex directions, stacking orders, or hiding mobile nav elements).
- **No Dual Engines or Workarounds**: Never introduce duplicate `--p-mobile` / `--p-desktop` variables, arbitrary breakpoint jumps, or raw `vw` typography overrides that break curve continuity.
- **Side Padding (`--px`) Decoupling**: Page gutter `--px` is clamped as `clamp(20px, 5vw, var(--m))` to guarantee a comfortable 20px edge margin on mobile without collapsing to zero.
- **Detailed Reference**: Read [`docs/BEZIER_FLUID_SCALING.md`](file:///c:/MarmikSoni/marmiksoni-portfolio/docs/BEZIER_FLUID_SCALING.md) for full derivations, breakpoint matrices, and component formula charts.

## 6. Page frames & alignment
- The home page is a sequence of frames with rules that hold at every screen size: the hero and the contact section are each exactly one screen tall, the About text lines up with its portrait's top edge, and the About intro and the Process intro share one set-paragraph style (`SetParagraph`). The Process section is text only: a small step label, a big title and a description per row, on one top line. Read [`docs/FRAME_PLAN.md`](docs/FRAME_PLAN.md) before changing spacing, breakpoints or those components.
- Use the `.trim` helper (with `--L`) to align text to an edge exactly; space trimmed blocks with `gap`, not margins. Add `sans` next to `.trim` on Satoshi text (section 3).
- Work projects scroll normally: no pinning, sticky stacking or scroll snapping. Project text lives in `src/content/projects.ts` (currently placeholders; projects three to nine are generated stand-ins for the list and cards).
- About and Work are also pages of their own (`/about`: the owner's first sentence as a two-line title, a hairline with a round mark, the text beside a tall portrait that meets the achievements band, built after a reference About page; `/work` with its two-line title, the list/grid switch, the list and cards, and "Show more"); the navbar links to them, and on phones (768px and below) a "Menu" button opens them full screen (`MobileMenu`: a portal outside `.page`, hidden through `TransitionLink`'s `onCovered`, after the transition has photographed the screen with the menu on it). Every page change plays the masked-window transition once, from the old page onto the new one (one animation, no panel with the page's name, no other wipe: the owner found the named panel redundant). Read the "Pages" part of [`docs/FRAME_PLAN.md`](docs/FRAME_PLAN.md) and "Page transition" in [`docs/TEXT_REVEAL.md`](docs/TEXT_REVEAL.md) before changing them.
- The contact form is drawn in one unit, `--u` (the size of its questions and answers), and every other size on the form is a multiple of it; its text is `.trim`med so the space above and below each row is equal, and its lines never react to focus or errors. The Send button is the site's pill (the owner rejected a round circle and a wide bar), magnetic, on the form's right edge with "* Required" opposite it (no closing line); its width never changes: what is inside it does (`data-phase`: a spinner and "Sending…", then a drawn tick "Delivered" or a cross "Couldn't send", then "Try again"; layers over a hidden width-keeping copy; the failure hold is `SEND`, `lib/motion.ts`), and it is `aria-disabled` while it does. After a send the form stays exactly as it is: only the button says "Delivered", until something is edited (the owner rejected a "Message delivered" page that replaced the form); the message box starts one line tall so its error sits as close as every other row's. The details column stays beside the form down to 768px, as on the reference; only a phone stacks it, and there the whole column moves into the footer below as its top row ("Reach me" beside "Socials", each with its links one under the other, then a line, then Copyright beside Local time, all in two shared columns). Its links lean gently (`MAGNET.gentle`), and the email address morphs to "Copied to clipboard" when copied. The page never jumps to a missing answer: `glideTo` (`SmoothScrollProvider`, values in `GLIDE`, `lib/motion.ts`) slides there slowly and focuses the field on arrival, so do not call `.focus()` or `scrollIntoView` on a field to point the visitor at it. The page's columns are fitted to a measured reference. Read the "`/contact`" part of [`docs/FRAME_PLAN.md`](docs/FRAME_PLAN.md) before changing it.
- Buttons that open a page are magnetic (`useMagnetic`, or `PillLink` for the "All work" pill) and are never inside a text reveal: the reveal's mask clips the button's edge as it rises, and would clip the lean. Only text is revealed.
- Every page's title is one class, `.page-title` (`globals.css`): the same size (`--page-title`), the same top for its capitals (`--page-title-top`) and the same left edge (`--e`; `--px` on phones, 560px and below) on `/work`, `/about`, `/contact` and the case study, as on the reference, where all page titles match (the owner asked for this). The case study's name is the same title at 1.143 times the size. A page adds only a wrapping width to its title: never its own `font-size`, margin or `--L`. Cards and hairlines sit at `--c`. Read the "Titles" part of [`docs/FRAME_PLAN.md`](docs/FRAME_PLAN.md) before changing any of it. The home hero and the 404 title are not page titles and stay as they are.
- Home-page layout breakpoints are 768px (stack), 1023px (Process descriptions drop under their titles) and 899px (the hero lede drops under the headline; above it the lede stays beside the headline, level with its last baseline, and wraps to fit the room, see `docs/FRAME_PLAN.md`, "Breakpoints"). Sizes still come from `--p`.
- Sections are separated by space alone, never by lines, number labels or boxes (the owner dislikes them). Space above a section is `--section-gap`; space inside one is `--block-gap`; sections have no bottom margin. See the "Sections" part of `docs/FRAME_PLAN.md`.

## 7. Text rendering: grayscale on purpose
- Text is meant to look like Dennis-style smooth grayscale, not Windows ClearType. On Windows, Chrome draws small text with colour-fringed ClearType unless its layer is composited, and that reads as "grainy". Large text (over about 48px) is already grayscale, so without this the page mixes both looks.
- `.page` has `will-change: transform` (globals.css) so all text inside it is smoothed in grayscale. This **replaces the old reasoning** in sections 2 and 4, which tried to keep ClearType. Still clean up leftover transforms (they can soften text at fractional positions), but a leftover transform no longer changes the smoothing style.
- `body` uses `text-rendering: geometricPrecision` for exact letter spacing. Trap's own `gasp` rendering hint already asks for grayscale at every size. Satoshi's hint was not checked: its text is grayscale because of the `.page` compositing above.
- To go back to ClearType, remove `will-change: transform` from `.page`.
