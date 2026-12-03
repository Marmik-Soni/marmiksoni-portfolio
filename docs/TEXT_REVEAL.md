# Text reveal: why it feels light

One reveal for every piece of text (`components/Reveal`, tuned in `REVEAL` in
`src/lib/motion.ts`). Each line drifts up a short way out of a mask while it
fades in, one line after another. Pictures, the navbar fade and the page
transition follow the same idea (see below), so everything moves with the same
hand.

## What makes it light (and what made it heavy)

How heavy a motion feels is mostly how fast it starts and how far it travels.

| | Before | Now |
|---|---|---|
| Travel | 200% of the line's height (97px for the 40px About statement) | 80% (39px) |
| Opening speed of the first line | about 220px/s | about 60px/s |
| Fade | none, so a hard mask edge was visible the whole way | own clock: 0.45s, `power1.out` (see "The pale ghost" below) |
| Position | 1.5s `power3.out` | 1.7s `power3.out` (a long, soft landing) |
| Gap between lines | 0.1s | 0.08s |

## The pale ghost (why the fade is short)

An element that is half faded in is a washed-out copy of itself. On the light
theme that is the worst case: dark text and dark photos fading up from an almost
white page look milky and grey, and on a large surface such as the portrait it
reads as a white wash passing over the picture. The first version used a slow
`sine.inOut` fade (1.1s for text, 1.3s for pictures), which keeps an element
under 90% strength for about 0.85s and 1s. That was reported as a "whitewash
flash" on text, photos, page changes and first load (every reveal uses the same
fade).

Now the fade only has to hide the mask's edge, so it is short and starts early:

| | Fade | Under 90% strength for |
|---|---|---|
| Text, before | 1.1s `sine.inOut` | about 0.85s |
| Text, now | 0.45s `power1.out` | about 0.3s |
| Pictures, before | 1.3s `sine.inOut` | about 1s |
| Pictures, now | 0.6s `power2.out` | about 0.3s |

The drift (1.7s, `power3.out`) is unchanged, so most of the time is still spent
settling, at full strength.

Measured frame by frame in the browser (1280x720, 144Hz): no dropped frames, the
line's position after the animation equals its position during it (no jump when
SplitText puts the plain text back), and all 21 reveals on the page finish with no
transform or opacity left inline.

## Tuning rules

- Make it lighter by moving less (`from`), not by slowing everything down: a long
  duration with big travel just looks sluggish. Do not lengthen the fade to make
  things "softer": it only keeps the content pale for longer (see above).
- Keep `from` under about 100. Past that the line has so far to go that it arrives
  fast again.
- The fade must finish before the position does, so the text is readable early and
  the rest of the time is only settling.
- Do not add blur: it is heavy to paint on large text and changes how the text is
  smoothed when it is removed.
- To check a change without a screen recording: sample each line's transform and
  opacity once per animation frame while the section scrolls into view, and compare
  the text's position just before and after the reveal ends.

## Justified or indented paragraphs

SplitText turns a paragraph into one block per line while it is revealed, then puts
the plain paragraph back. Two things that belong to the paragraph as a whole are
lost in between, so a paragraph that uses them must restore them on the lines or
it will visibly snap when the split is undone:

- `text-align: justify` does not justify a line that is alone in its block. Give
  the lines `text-align-last: justify` (and the last line `left`).
- `text-indent` is inherited by every line block, so each line would be indented.
  Set `text-indent: 0` on the lines and give the first line the same amount as
  `padding-left`.
- `text-indent` is also inherited by the **word boxes** SplitText creates while it
  measures where the lines break (every word becomes an inline-block). A
  percentage indent then adds about 4px plus 17% of the word to each of them, the
  measured lines come out wider than the real paragraph, and SplitText breaks the
  text too early (at 1920px: "giving" dropped to line 2, lines justified far wider
  than they are). It looks like a stretched, mis-broken paragraph that "fixes
  itself" when the split is undone. Only the paragraph itself may carry the indent:
  `.paragraph * { text-indent: 0 }`.

The lines are `.reveal-line` and their wrappers `.reveal-line-mask` (the Process
paragraph in `SetParagraph.module.css`, used by About and Process, is the working example). Check by measuring each
line's text and its left and right edge in the split state (right after load,
before scrolling) and again after the reveal ends: they must be identical (they are,
at 1920, 1440, 1003 and 375px wide). `text-wrap: pretty` is fine on the paragraph
once the indent is not inherited: the split and the plain paragraph then break the
same way.

## Pictures (`components/Picture`)

Every picture frame (the portrait, the Work photos, the case study pictures) drifts up a short way while it fades in: the same drift duration
and ease as the text, and a slightly longer fade (0.6s) because it is a bigger
surface. The drift is 10% of the frame's height, kept between 24px and 64px (see
`REVEAL_PICTURE`), so a small thumbnail and a large photo both feel like the
same gentle lift.

It used to be a clip-path wipe (Editorial, Curtain) and, for the Services photos,
a full-height slide inside a mask. A hard edge sweeping across a big picture is
the picture version of fast, far-travelling text, so it was replaced.

Only the frame moves. Never animate the `img` inside it: the Work photos push in on
hover with a CSS transition on the image's transform, and a reveal on the same
property would be smoothed by that transition and lag.

## Page transition: the masked window, twice (`PageTransition.tsx`, `globals.css`)

Changing page is two phases, one after the other (the owner's idea: first the
name of where you are going, then the page itself), and **both phases are the
same animation**: the masked window below. A first version used a plain
bottom-to-top wipe for the name; the owner asked for the custom window in both,
so there is no other transition animation on the site.

1. **The name.** The window opens onto a full-screen panel in the opposite colour
   to the page (ink on a light page, canvas on a dark one), over the dimmed old
   page. The destination's name rises into the panel's middle out of a mask, like
   a text reveal, starting as the window nears full size. "About", "Work",
   "Contact", or a project's title (the `label` prop on `TransitionLink`; with no
   label the name comes from the address).
2. **The page.** The window opens again, this time onto the new page, over the
   dimmed panel. The panel is hidden just before the new page is captured, and the
   route changes inside this second transition.

Both are View Transitions (`document.startViewTransition`) that run the same CSS
(`::view-transition-new(root)` clipped by `page-window`, the old page dimmed by
`page-dim`), so they cannot drift apart. The first one's update callback only
shows the panel; the second one's changes the route. GSAP owns just the name
rising and a short rest (`PAGE_SWIPE` in `src/lib/motion.ts`: 0.55s, starting 0.3s
in, then 0.1s). The rise and the rest add up to the window's length, so window 2
follows window 1 with no dead pause. At full frame rate that is 0.95s for window 1,
then 0.95s for window 2: roughly 1.9s in all (it was about 2.4s: 1.1s windows, a
longer name rise and rest, and a gap between them).

Checked in the browser by pausing the two windows' animations: window 1 at 450ms
is a dark window about two-thirds of the screen wide over the dimmed old page,
with the name in it, and at 800ms it is nearly full with a thin dim edge; window 2
at 450ms is the new page in the same window over the dimmed panel, and at 800ms
nearly full. Afterwards nothing is left behind: no inline style on the panel or
the name, the `page-transition` class is removed, the panel is hidden.

Rules this relies on:

- The panel is rendered by `PageTransitionProvider`, outside `.page`. `.page` has
  `will-change: transform`, which would make a fixed element inside it a box in
  the page instead of the screen. It is shown with a `data-active` attribute.
- Clicking a second link during the transition is never swallowed: the running
  transition is cancelled (skipped, name timeline killed, panel hidden, class
  removed) and the new link navigates at once. Clicking the same link twice is
  ignored. A skipped View Transition still runs its update callback a moment later,
  so both callbacks check that they were not cancelled (without that, a link
  clicked within a frame of the previous one left the panel up over the page).
- `TransitionLink` takes an `onCovered` callback for things that sit on top of the
  page (the phone menu). It runs inside the first transition's update callback,
  wrapped in `flushSync` so React has updated the DOM before the browser takes its
  second snapshot, or at once when the page simply changes. That is what lets the
  first snapshot be the screen the visitor was looking at: hiding the menu when
  the link is tapped (the first version did) removes it before the old page is
  photographed, and the window opens over the page behind it with a visible pop.
- Same-page links, reduced motion, a hidden tab and browsers without the View
  Transitions API skip both phases and just change page. The back and forward
  buttons are plain navigation.
- Arriving on the new page calls `jumpTo` (Lenis) from the provider's layout
  effect. GSAP can throw there while it measures triggers created a moment ago, if
  a once-only trigger already in view removes itself mid-loop (seen twice in the
  console, not reproduced in testing). `go()` catches it and retries one frame
  later, then falls back to `window.scrollTo(0, 0)`, so the screen is never stuck.

### The masked window (`globals.css`, "Page transition")

A masked window, studied from a reference screen recording (OSMO's "Masked
Window Transition" demo; only the method is borrowed). The new page is cut to a
tiny rounded window at the bottom centre of the screen. The window rises and
grows until it fills the screen, while the old page stays still and dims behind
it. Only the window moves: the page inside it never scales or shifts.

What the recording shows, frame by frame (30fps, about 0.8s from the first dot to
full screen; sizes and brightness are estimated from the frames):

1. A dot about 15px wide appears at the bottom centre, already showing the new
   page. It grows slowly for the first few frames.
2. It rises and widens quickly: about 57% of the screen width after 0.23s, 90%
   after 0.37s. Its bottom edge stays near the bottom of the screen; the top
   edge does the rising.
3. The old page dims to about two-thirds brightness as it goes.
4. A long soft tail: the last few percent take as long as the first 90%. The old
   page shows as a thin dim frame around the window for a moment, then the window
   is full-bleed. Corner radius shrinks to 0 as it arrives.
5. The recording also goes back to the first page with the same effect, so one
   effect serves every link.

Ours: `clip-path` on `::view-transition-new(root)` from `inset()` at the bottom
centre (28x16px, 16px radius) to `inset(0)`, 0.95s, `cubic-bezier(0.4, 0, 0.2, 1)`
(a gentle start, an unhurried middle, a soft landing). The old page dims to 55% over
the same curve, on the black `::view-transition` background. Text on the new page
starts after `TRANSITION_REVEAL_DELAY` (0.45s), as the window nears full size.

Why that curve: the first version was 1.1s on `cubic-bezier(0.5, 0, 0.1, 1)`, which
is sharp in the middle (it travels 3.4x its average speed at the fastest moment) and
read as abrupt. The curve and duration were picked by computing each candidate's
speed along the way: `(0.4, 0, 0.2, 1)` at 0.95s peaks at 2.9x the average (about
14% gentler, in absolute terms), reaches 90% at 0.60s instead of 0.66s and is 98% done
at 0.78s instead of 0.88s. The reference recording takes about 0.8s to full screen,
so this is still a little slower than it, on purpose. To go faster, shorten both
`globals.css` durations and `PAGE_SWIPE` together (keep start + duration + hold equal
to the window).

Not copied: the reference keeps its navbar fixed above the transition. Ours is
part of the page and scrolls away, so it dims and opens with the page. Giving it
its own `view-transition-name` would make it slide from wherever it was scrolled
to.

Checked in the browser by pausing the browser's transition animations at set
moments (1280x720, light): at 150ms a small dot at the bottom centre; at 470ms the
window is 70% of the way (70% wide, top edge at 30%) over a page dimmed to 69%; at
640ms it is nearly full with a thin dim edge; at 860ms it is full. Afterwards the
transition class is removed and nothing is left hidden.
