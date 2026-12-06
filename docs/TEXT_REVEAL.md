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

## The form's roll (`ContactForm/rollAnswers.ts`, `SEND.roll`)

After a message is delivered the contact form says so with the same hand as a reveal,
not a new screen (the owner's request, 2026-12-06: "the text reveal style transition,
like a roll where text changes from message to placeholder", and the same between
"* Required" and the thank-you, both ways). Text always rolls **up**: what leaves
drifts up out of its mask while it fades, what arrives rises from below.

| | Reveal | The form's roll |
|---|---|---|
| Travel | `REVEAL.from`, 80% of the line | the same, both ways |
| Leaving | n/a | 0.5s `power2.inOut`, fade 0.32s `power1.in` |
| Arriving | 1.7s `power3.out`, fade 0.45s `power1.out` | 1.0s `power3.out`, the same fade |
| Between lines / rows | 0.08s | 0.08s lines, 0.07s rows |
| The newcomer starts | at once | 0.15s after the leaver, so they cross |

Only the landing is shorter: it is feedback to a click, not a page's entrance. The
fade stays at `REVEAL.fade` for the reason above (a slow fade is a pale ghost).

- **The answers** (`rollAnswers.ts`, GSAP + SplitText, the same `reveal-line` masks as
  `Reveal`). A field's own text cannot be transformed (and `::placeholder` allows no
  `transform`), so each answer that has something in it gets a copy laid over it for
  the length of the roll: the typed words and the placeholder, in the field's own
  computed type, split into lines behind masks. The real field is emptied at once with
  its text and placeholder transparent (`data-rolling`); when the timeline ends the copy
  is removed and the real placeholder, the same words in the same place, shows. Check
  that handoff by holding the copy over the real placeholder: they must coincide (they
  do, at 1440 and 390), and the new line must come to rest where the typed text started
  (646px and 1304px, before and after, at 1440). A one-line answer ends in "…" when it
  does not fit, as the field does (`.rollOne`). The message box, which grows with what
  is typed, closes to its **measured** empty height over 0.9s with a CSS transition
  between two heights in pixels (it cannot move to or from `auto`); on a phone the empty
  box is two lines, because its placeholder wraps.
- **The note** is CSS only: two spans in one grid cell behind a mask (`overflow: clip`
  with the descender room `.reveal-line-mask` has), `data-state` `on | in | out | off`,
  and four keyframes: `note-rise` and `note-appear` for what arrives (`backwards` fill,
  so nothing is held after), `note-leave` and `note-vanish` for what leaves. The
  resting values are the plain ones, so no transform or opacity is left at rest
  (checked: `none` and 1).
- **Interruptions.** Typing before the roll starts means nothing is emptied; typing
  during it removes the copies and releases the box's height, and what was typed stays.
- **Checking it.** The Browser pane runs a page that is not in front at about 1 frame
  per second, which makes any frame sampling meaningless: front the tab first
  (`tabs_select`), then count `requestAnimationFrame` gaps over the roll (204 frames over
  1.4s at 144Hz, none over 8ms). To see a mid-roll frame, arm the send in a `setTimeout`
  and screenshot about 2s after the click.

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

## Page transition: one masked window (`PageTransition.tsx`, `globals.css`)

Changing page plays **one** animation: the masked window below, opening from the
old page onto the new one. It used to play twice (first onto a full-screen panel
that named the page you were going to, then onto the page itself); the owner found
the named panel redundant and asked for a single transition, so the panel, the
name, its GSAP rise and the `label` prop on `TransitionLink` are gone. There is no
other transition animation on the site.

It is one View Transition (`document.startViewTransition`) running the CSS below
(`::view-transition-new(root)` clipped by `page-window`, the old page dimmed by
`page-dim`). The update callback changes the route and waits for the new page, then
the browser opens the window onto it. GSAP owns nothing here. At full frame rate
the window takes 0.95s; the route change before it adds the time the new page needs
to render (about 100 to 150ms on a warm dev server, longer on a cold route), during
which the old page simply stays as it is. In all that is roughly 1.1s (it was about
1.9s with the named panel, and 2.4s before that).

Checked in the browser by pausing the animations: at 450ms the new page is in a
window about two-thirds of the screen wide over the dimmed old page; afterwards
nothing is left behind: the `page-transition` class is removed and no animation or
inline style remains.

Rules this relies on:

- Clicking a second link during the transition is never swallowed: the running
  transition is cancelled (skipped, class removed) and the new link navigates at
  once. Clicking the same link twice is ignored. A skipped View Transition still
  runs its update callback a moment later, so the callback checks that it was not
  cancelled (otherwise the cancelled link would navigate after the new one).
- `TransitionLink` takes an `onCovered` callback for things that sit on top of the
  page (the phone menu). It runs inside the transition's update callback, before the
  route changes, wrapped in `flushSync` so React has updated the DOM before the
  browser takes its second snapshot, or at once when the page simply changes. The
  old snapshot has already been taken by then, so it shows the menu the visitor
  was looking at and the window opens over it. Hiding the menu when the link is
  tapped (the first version did) removes it before the old page is photographed,
  and the window opens over the page behind it with a visible pop.
- Same-page links, reduced motion, a hidden tab and browsers without the View
  Transitions API skip the animation and just change page. The back and forward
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
`globals.css` durations (and `TRANSITION_REVEAL_DELAY` with them).

Not copied: the reference keeps its navbar fixed above the transition. Ours is
part of the page and scrolls away, so it dims and opens with the page. Giving it
its own `view-transition-name` would make it slide from wherever it was scrolled
to.

Checked in the browser by pausing the browser's transition animations at set
moments (1280x720, light): at 150ms a small dot at the bottom centre; at 470ms the
window is 70% of the way (70% wide, top edge at 30%) over a page dimmed to 69%; at
640ms it is nearly full with a thin dim edge; at 860ms it is full. Afterwards the
transition class is removed and nothing is left hidden.

## Layout switch: list and cards (`WorkIndex.tsx`, `VIEW_SWITCH` in `motion.ts`)

The Work page can show its projects as a list or as cards (the two round buttons
under the title, on every screen). Switching plays one animation, studied from a screen
recording of another site's list-and-grid switch (30fps, 5.4s, two switches each
way; only the method is borrowed). What the frames show, grid to list (list to grid
is the same thing backwards):

1. **The text fades out where it stands**, in about 0.15s: the names, tags and
   years of the old layout go while the pictures have not moved yet.
2. **The pictures glide and shrink** to the thumbnails in the list, over about
   0.45s, one after another: they stack up and overlap on the way, in a diagonal
   cascade, rather than all shrinking together. They are cropped, not squashed.
3. **The new text fades in** (rows, hairlines, tags) as the last pictures settle,
   in about 0.25s.

All of it takes about 0.8s.

Ours, the same three beats (`VIEW_SWITCH`): text out 0.18s `power1.out`; every
picture moved with GSAP Flip over 0.6s `power2.inOut`, `0.035s` apart; the new text
in over 0.3s from 0.42s after the move starts, `0.02s` apart. It plays on every
screen size (phones and tablets move between the cards and the compact list the
same way); reduced motion changes layout at once.

How it works:

- One DOM, two layouts. Every project is one `li` whose `data-view` ancestor picks
  the list or the card CSS, so the picture (`[data-thumb]`) is the same element in
  both and Flip can move it. Two separate lists could not be moved between.
- Step 1 tweens `[data-fade]` (and the preview panels' own text) to opacity 0.
  Step 2 captures the pictures' state, switches the layout in one `flushSync`
  React update, and `Flip.from(..., { scale: false })`. `scale: false` animates
  width and height instead of stretching, so a picture re-crops as its shape
  changes (card to thumbnail is a very different shape). Step 3 fades the text
  back in with `clearProps: 'opacity'`.
- The panels' brand names and corner text are too big for a thumbnail, so they are
  hidden in the list; they fade out before the switch and back in after it, so
  they never pop.
- A second click is ignored while it runs (`switching`), and `ScrollTrigger.refresh()`
  runs at the end because the page height changed.
- The text blocks keep their reveal-on-scroll (SplitText) behaviour: the fade acts
  on the blocks themselves, the reveal on the lines inside, and unrevealed blocks
  are `visibility: hidden`, so fading them in does not show them early.
- Hovering a list row steps the other rows' text back to the lighter grey with a
  colour transition, not opacity: GSAP animates opacity inline, and a CSS opacity
  transition would smooth (lag) it.

Checked in the browser (1440x900) by sampling the first and third pictures and
the first name once per animation frame: opacity 1 to 0 in 170ms; the first picture
then grows from 66x50 to 583x622 over the next ~540ms with its top edge easing up
from 695 to 654, the third picture arriving about 85ms after it (two steps of the stagger); the new text
runs from 0.2 to 1 opacity between 710 and 980ms (237 frames, no jump at either
end). Afterwards no inline width, height or transform is left on a picture.
