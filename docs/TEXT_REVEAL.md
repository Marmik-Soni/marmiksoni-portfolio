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
| Fade | none, so a hard mask edge was visible the whole way | own clock: 0.35s, `power1.out` (see "The pale ghost" below) |
| Position | 1.5s `power3.out` | 1.15s `butter` (1.7s `power3.out` until 2026-12-29) |
| Gap between lines | 0.1s | 0.08s |
| Starts when | the block's top is at 90% of the screen | at 98%, as it comes on screen |

**The ease is `butter`** (`cubic-bezier(0.25, 0.25, 0.1, 1)`, `lib/gsap.ts`; the owner asked for
"much better text reveal, smoother like butter", 2026-12-29). `power3.out` sets off at full
speed, which reads as a snap however long it lasts, and the first answer to the review, the same
ease in 0.8s, made that worse. `butter` sets off almost from rest, covers 80% of the way in the
first third and spends the rest landing, so the text is readable early. The drift was 1.7s before
the review, and began once a block was a tenth of the way up the screen, so a visitor who
scrolled met empty spaces.

**Back and forward show the page as it was.** What the browser's back button brings back does
not arrive again (`wasRestored`, `lib/restored.ts`): text, titles, pictures and the "Live site"
button are simply there.

**A stall does not make text jump.** `gsap.ticker.lagSmoothing(100, 33)`
(`SmoothScrollProvider`): after a frame longer than 100ms, animations carry on from where they
were.

## The page title (`components/Headline`)

The title a page opens with is the site's main moment (the owner, 2026-12-29), so it has a longer
version of the reveal: each line rises its whole height (108%) out of its mask in 1.5s on
`butter`, 0.11s after the one before, with a 0.5s fade.

- **The mask's edge is soft** (`mask-image`, a gradient over the last 0.28em): the letters melt
  in instead of being cut. The gradient is below the descenders, so nothing is faded at rest.
- **CSS alone**, so the title shows as soon as the page does and never waits for the site's
  scripts (`Reveal` hides the text until GSAP has loaded and split it). Only transform and
  opacity move, which the browser's compositor plays: scripts starting up cannot make it stutter.
- The lines are given in the code (`lines`); one that does not fit wraps and rises as one piece.
- Its typeface, Trap, is inside the stylesheet (`styles/fonts.css`), there from the first frame.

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
| Text, now | 0.35s `power1.out` | about 0.25s |
| Pictures, before | 1.3s `sine.inOut` | about 1s |
| Pictures, now | 0.4s `power2.out` | about 0.2s |

The drift (1.15s, `butter`) is longer than the fade, so most of the time is still spent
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
| Arriving | 1.15s `butter`, fade 0.35s `power1.out` | 1.0s `butter`, the same fade |
| Between lines / rows | 0.08s | 0.08s lines, 0.07s rows |
| The newcomer starts | at once | 0.15s after the leaver, so they cross |

The fade stays at `REVEAL.fade` for the reason above (a slow fade is a pale ghost).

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

**Hyphenation does not work with the split (tried 2026-12-06, 375px).** Soft hyphens
(`&shy;`) in the copy, or `hyphens: auto`, would fix the wide gaps a justified phone
paragraph has around long words ("preferences personal"). But while it measures,
SplitText turns every word into an inline-block, which cannot break inside, so the
split lines never use a hyphen and the plain paragraph that replaces them at the end
does: the lines differ (with `&shy;` in "creativity", "interfaces", "collaboration",
"preferences" the About paragraph went from "where creativity meets / user-friendly
interfaces, and" to "where creativity meets user-friendly / interfaces, and my") and
the text jumps when the reveal ends. Hyphenation needs the reveal changed first (for
example, never reverting on phones, with lines found by a hyphen-aware measure). The
copy files were put back as they were. The owner does not want cut words in these
paragraphs anyway ("no cutting words please", 2026-12-06, after seeing "collab-oration"
on the dev server while the test copy was in).

**A hyphen inside a word is a break too.** The same reasoning applies to the hyphen in
"user-friendly": the split treats it as one word, the plain paragraph breaks after the
hyphen ("user-" / "friendly"), and the text jumps at the end of the reveal. So
`SetParagraph` holds every hyphenated word together (`whole()` in `SetParagraph.tsx`:
a `white-space: nowrap` span), and the paragraph has `hyphens: none`. Check with
`getClientRects()` on each word: none may have rects on two lines (320 to 768px: none).

## Text must not move after it appears (owner, 2026-12-06: "the text shifts after a few seconds")

Two things made text jump one to three seconds after a page opened, on every page:

1. **Fonts that arrived late.** The text was split and measured in the fallback font, and
   re-laid out when the real one came in: the hero moved sideways, the lede went from
   three lines to two, the Process descriptions re-wrapped. Satoshi (every lede,
   description, caption and label) was not preloaded; Trap was. Now Satoshi is preloaded
   (`layout.tsx`), Trap is inside the stylesheet, what stands in for Satoshi until it comes is
   drawn at its width (`Satoshi Fallback`, `styles/fonts.css`), and `Reveal` does not split anything until `fontsReady()`
   (`lib/fonts.ts`) says they are in: it asks for each face outright with
   `document.fonts.load` (`document.fonts.ready` resolves at once if no text has asked
   for a font yet), so the hidden text waits and the reveal starts in the right font.
   It gives up after `FONT_WAIT` (`lib/motion.ts`, about 3s from the page opening, under
   the 4s after which the CSS shows hidden text anyway) so a missing font cannot hold
   text back; `autoSplit` still re-splits if the font turns up after that. Once the
   fonts are in, every call resolves in a microtask, so a page change never waits.
   `SmoothScrollProvider` also calls `ScrollTrigger.refresh()` once they are in, because
   triggers made earlier were measured in the fallback.
2. **A hyphen at the end of the reveal.** Every revealed block now holds its hyphenated
   words whole (`keepHyphenatedWordsWhole` in `Reveal.tsx`, the same rule as
   `whole()` above, applied to all `data-reveal` text): a `white-space: nowrap` span is
   put in before the split, so the split lines and the plain text have the same breaks
   and nothing re-wraps when the split is reverted. Without it the Process description
   "...from wireframes to high-fidelity prototypes..." was four lines while split and
   three once plain (1536px wide, 26px lost, everything below jumped).

**Do not try to fix (2) with SplitText's `wordDelimiter`.** Cutting words after hyphens
looks right for plain text, but SplitText cuts a nested element (`.soft`, `.whole`) across
lines by dropping `word.length + 1` characters per word, so any delimiter that is not one
separator character corrupts the measure inside spans: the justified About paragraph broke
a line early (5 lines split, 4 plain) at 1280 and 1440px.

**The test.** `pnpm test:browser` (`tests/browser/`, also in CI) checks both on every kind of
page at 390, 1440 and 1536px, with fonts at once and 2s late: it notes where each word is laid
out in each frame and fails if one moves more than 1px after its block appears. It does not care
how a reveal is made. It leaves out the navbar and the form's notes, which are not revealed, and
fonts later than `FONT_WAIT`, where the text is shown in the fallback and does move. To look
closer, or at other widths, by hand:

**Checking it.** Headless Chrome over CDP (the Browser pane's timing is unreliable). For
(1) hold the font files back with the Fetch domain (`Fetch.enable` on `*/fonts/*`, continue
each request after 2.5s) and log every text block's width, height and top each frame:
the first split must come after the fonts, and nothing may change after it. For (2)
compare every block's text rectangles in the last frame before its split is reverted and
the first frame after (per line: left, top, right, by `Range` over each text node, not
over the block, or the wrapper boxes count as lines) and the page height: none may
move. Sweep widths (390, 600, 800, 900, 1024, 1100, 1280, 1366, 1440, 1536, 1600, 1920):
the break depends on the exact width, and 1440 and 1536 were the ones that failed.

## Pictures (`components/Picture`)

Every picture frame (the portrait, the Work photos, the case study pictures) drifts up a short way while it fades in: the same drift duration
and ease as the text, and a slightly longer fade (0.4s) because it is a bigger
surface. The drift is 10% of the frame's height, kept between 24px and 64px (see
`REVEAL_PICTURE`), so a small thumbnail and a large photo both feel like the
same gentle lift.

It used to be a clip-path wipe (Editorial, Curtain) and, for the Services photos,
a full-height slide inside a mask. A hard edge sweeping across a big picture is
the picture version of fast, far-travelling text, so it was replaced.

Only the frame moves. Never animate the `img` inside it: the Work photos push in on
hover with a CSS transition on the image's transform, and a reveal on the same
property would be smoothed by that transition and lag.

## Page transition: one masked window (`PageTransition.tsx`, `styles/transition.css`)

Changing page plays **one** animation: the masked window below, opening from the
old page onto the new one. It used to play twice (first onto a full-screen panel
that named the page you were going to, then onto the page itself); the owner found
the named panel redundant and asked for a single transition, so the panel, the
name, its GSAP rise and the `label` prop on `TransitionLink` are gone. There is no
other transition animation on the site.

It is one View Transition (`document.startViewTransition`) running the CSS below
(`::view-transition-new(root)` clipped by `page-window`, the old page dimmed by
`page-dim`). The update callback changes the route and waits for the new page, then
the browser opens the window onto it. GSAP owns nothing here. The window takes 1.05s.

**Load first, animate after.** The browser draws nothing between its two pictures, so nothing in
that gap may wait for the network (it used to: a slow page froze the screen for up to 3s). Every
page ends in `<PageReady />`, which holds the new page back behind a gate (`lib/pageGate.ts`)
once it is loaded; Next.js changes route in a React transition, so meanwhile the old page is
still on screen and still works. Only when the gate is reached does the transition start, and
putting the page in place is then a matter of milliseconds. A link whose page takes longer than
0.2s breathes (`a[aria-busy]`, `styles/transition.css`). **A new page needs `<PageReady />` as
its last child**; without it the page opens, but with no animation.

Checked in the browser by pausing the animations (at the old 0.95s): at 450ms the new page is in a
window about two-thirds of the screen wide over the dimmed old page; afterwards
nothing is left behind: the `page-transition` class is removed and no animation or
inline style remains.

Rules this relies on:

- **No click is lost.** A second link, while the first page loads or its window opens, takes over
  at once: the last press wins (the same link twice is ignored). While the window opens the
  browser shows pictures, and a click lands on `<html>`: `useClicksDuringTransition` ends the
  animation and gives the click to what is really there, link, button or field. A skipped View
  Transition still runs its update callback a moment later, so the callback checks that it was
  not cancelled.
- `TransitionLink` takes an `onCovered` callback for things that sit on top of the
  page (the phone menu). It runs inside the transition's update callback, before the
  new page is let in, wrapped in `flushSync` so React has updated the DOM before the
  browser takes its second snapshot, or at once when the page simply changes. The
  old snapshot has already been taken by then, so it shows the menu the visitor
  was looking at and the window opens over it. Hiding the menu when the link is
  tapped (the first version did) removes it before the old page is photographed,
  and the window opens over the page behind it with a visible pop.
- A pill that opens a page (`TransitionLink` with `settle`) is not waited for: whatever it was
  doing is put at its end as the old page is photographed. See "The shared pill" in
  `FRAME_PLAN.md`.
- The phone menu does not wait for anything: its lines are layers of the transition itself
  (`globals.css`, "The phone menu's lines") and drop into their masks, the last first, an
  ease-in, while the window rises (owner: "it first closes the menu, then it transitions:
  not smooth, I need chained actions"). The menu is never faded, and the page never waits
  for it. The rest of the menu stays in the old page's picture. See "The phone menu" in
  `FRAME_PLAN.md`.
- Same-page links, reduced motion, a hidden tab and browsers without the View
  Transitions API skip the animation and just change page. The back and forward
  buttons are plain navigation.
- Arriving on the new page calls `jumpTo` (Lenis) from the provider's layout
  effect. GSAP can throw there while it measures triggers created a moment ago, if
  a once-only trigger already in view removes itself mid-loop ("Cannot read properties
  of undefined (reading 'end')"; seen twice in the console, then reproduced on 2026-12-06
  by a touch tap into a case study at 390px). `arrived()` catches it and retries 60ms later,
  then falls back to `window.scrollTo(0, 0)`, so the screen is never stuck. **The retry
  is a timer, never `requestAnimationFrame`**: while the transition's update callback is
  pending the browser holds back rendering, so no frame comes until it gives up after
  4s ("Transition was aborted because of timeout in DOM update") and the transition is
  thrown away (the first version did this: the page still changed, but with no animation
  and four seconds late).

### The form's error messages

**An answer left empty shows its message as its placeholder** (owner, 2026-12-06: "why don't we use
the placeholder text as the validation text? The same effect as when the message is delivered and
the text rolls back to the placeholder... and as the user starts typing they go away"). The
three that cannot be skipped (name, email, message) have a "left empty" message
(`isMissingError`, `lib/contact.ts`); when Send finds one, `rollPlaceholdersTo`
(`ContactForm/rollAnswers.ts`) rolls the field's placeholder out and the message, in the error
colour, in: the same `rollLines` as the form's roll after a delivery (`SEND.roll`, same hand as
`REVEAL`), rows one after another. A field's own placeholder cannot be moved, so as in that roll
a copy is laid over the field for the length of it (`data-rolling` hides the real one) and, when
it is over, the real placeholder (the form puts the message in the `placeholder` prop, red
through `aria-invalid`) shows the same words in the same place. It takes the placeholder's room,
so **nothing on the page moves**: no jump, no new height. Typing stops the roll and, as with any
placeholder, the first character removes it. A second Send does not roll again what is already
showing. Screen readers get the message from a visually hidden line (`aria-describedby`).

**An answer with words in it keeps them**, so its message (an email that does not look right, too
many characters) is a line below it, which opens like a text reveal and not with a jump (`FieldError`,
`ContactForm.tsx`; the first version of the owner's complaint). The room is a grid row
(`grid-template-rows: 0fr` to `1fr`, 0.65s on the form's ease, so the height moves without being
measured), and the line rises out of the room's mask (`translateY(90%)` to none, 1s on
`REVEAL.ease`'s curve, a 0.45s fade, both 0.08s late). Leaving is the arrival backwards: the line
drops back into the mask (0.4s, an ease in), the opacity goes only once it has dropped, and the
room closes after (0.5s, 0.1s late). The component keeps the last message while it leaves, so
there are words to drop, and it is `inert` while closed. No transform is left at rest. The mask's
`clip-path` is open a little at the sides and below, for the letters' tails (the line is trimmed
to its baseline).

### The masked window (`styles/transition.css`)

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
centre (28x16px, 16px radius) to `inset(0)`, 1.05s, `cubic-bezier(0.4, 0, 0.15, 1)`
(a gentle start, an unhurried middle, a soft landing). The old page dims to 55% over
the same curve, on the black `::view-transition` background. Text on the new page
starts after `TRANSITION_REVEAL_DELAY` (0.4s), as the window opens.

Why that curve: the first version was 1.1s on `cubic-bezier(0.5, 0, 0.1, 1)`, which
is sharp in the middle (it travels 3.4x its average speed at the fastest moment) and
read as abrupt. The curve and duration were picked by computing each candidate's
speed along the way: `(0.4, 0, 0.2, 1)` at 0.95s peaks at 2.9x the average (about
14% gentler, in absolute terms), reaches 90% at 0.60s instead of 0.66s and is 98% done
at 0.78s instead of 0.88s. The reference recording takes about 0.8s to full screen,
so 0.95s was a little slower than it, on purpose. The 2026-12-29 review made it 0.6s, which the owner found
too fast ("slow enough for clients but still remain smooth"), so it is 1.05s with a slightly
longer landing. What was slow before was the waiting in front of it (the pill, the network), and
that is gone. To change it, set both durations in
`styles/transition.css` (and `TRANSITION_REVEAL_DELAY` with them).

Not copied: the reference keeps its navbar fixed above the transition. Ours is
part of the page and scrolls away, so it dims and opens with the page. Giving it
its own `view-transition-name` would make it slide from wherever it was scrolled
to.

Checked in the browser by pausing the browser's transition animations at set
moments (1280x720, light, at the old 0.95s): at 150ms a small dot at the bottom centre; at 470ms the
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
