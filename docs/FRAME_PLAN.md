# Page frames and alignment

The home page is a sequence of frames. Each one has a rule that holds at every
screen size, so nothing lines up "by luck" at one width and drifts at another.

## The frames

| # | Frame | Rule |
|---|---|---|
| 1 | **Hero** | Exactly one screen: the navbar row plus the hero. The headline sits at the bottom, and the end of its last line, descender included, is one `--edge` above the screen edge. Beside the headline (1024px and up) the lede's last baseline is on the headline's last baseline. Under it (1023px and below) the lede's last line is one `--edge` above the screen edge, right-aligned. The two never overlap. |
| 2 | **About** | An opening paragraph in large type (the set-paragraph style, see "About and the set paragraph"), then a row with smaller text on the left and the portrait on the right. The text's first capitals meet the portrait's top edge. |
| 3 | **Process** | An intro line, then five steps, text only (no photos). Each row is a small step label, a big title and the description, all starting on the same top line (each is trimmed to its capitals). See "Process" below. |
| 4 | **Contact** | Exactly one screen, so at the end of the page nothing from the section above shows. The links row's lowest ink is one `--edge` above the screen edge, the same margin as the hero. |

Between frames the page flows normally.

### Sections (how the frames are separated)

Sections are told apart by space alone. There are no lines, number labels, boxes
or colour changes between them (tried and removed: thin lines with "01/ About"
labels looked heavy).

- `--section-gap` (globals.css): the space above each section. It runs from about
  100px on phones to about 175px at 1280px wide (13.6% of the width) and 288px at
  2560px, so the gap stays generous at every size.
- `--block-gap`: the smaller space between parts inside one section (About's
  paragraph to its portrait, Process' intro to its rows; both put two of them
  under the big paragraph).
- Sections have no bottom margin, so gaps never add up: the space between two
  sections is exactly one `--section-gap`. Space between projects inside Work is
  smaller on purpose, so a project break reads smaller than a section break.
- The contact frame is a full screen of its own, so it needs no extra gap; the
  call to action is centred in it.

Page order on the home page: Hero (`#top`), About (`#about`), Process
(`#process`), Work (`#work`), then the footer (the contact frame). The navbar links
to the About page, the Work page and Let's talk (all routes, each with the
page transition: see "Pages" below and docs/TEXT_REVEAL.md).

### About and the set paragraph

The About copy is the owner's own words (`src/content/about.ts`, as of 2026-12-03),
in three parts:

1. **Intro**: "I help brands stand out in the digital era. My work sits where
   creativity meets ..." in the set-paragraph style, the same as the Process intro.
   The style lives in one place, `components/SetParagraph`: from tablet width up
   the first line starts at the third column, every line is justified to both
   edges, leading is tight (1.12) and the size is `calc(26px + 34px * var(--p))`
   (52px at 1920px; 3 lines at 1920px, 4 at 1440px, 9 on a 375px phone). On phones
   (768px and below) the lines are left-aligned instead (a justified paragraph
   leaves huge gaps at 335px wide), with the first line set in by 25%.
   `text-wrap: pretty` keeps a lone word off the last line.
2. **Lead**: "I'm passionate about web technologies ..." as smaller text (`.lead`,
   `calc(18px + 8px * var(--p))`) in columns 1 to 5, beside the portrait (columns 7
   to 12). Its first capitals meet the portrait's top edge at every width (within
   1px at 1920, 1440 and 770px). The row is as tall as the taller of the two, and
   the portrait stretches (and crops) if the text is ever taller.
3. **Aside**: "Away from the screen, you'll find me reading ..." under the lead, one blank
   line down (`gap`, 1.45 x the lead size) and in the lighter grey.

Both text blocks are trimmed (`.trim`), so they are spaced with `gap`. Under the
intro there are two `--block-gap` before the row, as under the Process intro. On
phones the order is intro, portrait, lead and aside, at the page margins.

Phrases can be set in the lighter grey by passing parts instead of a string to
`SetParagraph` (the Process intro does; the About intro does not).

### Process (was Services)

Laid out as a steps page (the owner's reference, a "stages of process" layout):
an intro line, then five steps, each a small "Step n" label, a big title and a
short description. Without the reference's lines: the intro and the rows are
separated by space. Under the intro there are two `--block-gap` (166px at 1920px
wide, 80px on a phone) before the first step: it is a big block of type and needs
more room than the rows have between each other (`--step-gap`, 1.25 x
`--block-gap`, 104px at 1920px), or the first step feels stuck to it.

- The intro is a first-person paraphrase of the reference's opening paragraph
  (no "process" label above it). Two phrases are in the lighter grey, as in the
  reference.
- The intro is the set paragraph described above (`components/SetParagraph`),
  the same as About: the first line starts at the third column, where the step
  titles start (229px at 1440px wide).
- 1024px and up: label in columns 1 to 2, title in 3 to 8, description in 9 to 12.
  The title is `calc(30px + 58px * var(--p))` (about 59px at 1440px wide).
- 1023px and below: the description drops under the title, in columns 3 to 10.
- 768px and below: label, title and description stack from the page margin.
- All the text is in `src/content/process.ts`, and it is **draft copy**: the
  descriptions are written to be technical (Figma, stack, accessibility, SEO,
  structured data for search and AI visibility) and have not been reviewed.
- The old three-service list is gone from the site, including the contact form.
  The form's "Where can I help?" is now a simple optional text field where people
  answer in their own words (all the form's wording is in
  `src/content/contactCopy.ts`).
- The `service-*.jpg` pictures are not used here any more. They are still the
  placeholder project pictures in `src/content/projects.ts`.

### Work (after Process, before the contact frame)

One block per featured project (the first two in `src/content/projects.ts`),
one after another in normal scroll: nothing pins, steps or snaps. Each is a
header (the title on the left, a short description and two small buttons on the
right, after the owner's "Korr" reference image: format only), then one wide photo
(5:2 on larger screens, so about 2.5:1, and 3:2 on phones: still landscape, the shape of the pictures themselves). The gap between projects follows the `--p` curve, and
the section keeps a `--m * 2` margin before the contact frame. The photo is
cropped to that shape, so use wide images with the subject near the middle.

- The header has one top line: the title and the description (`tagline` in
  projects.ts, written to run two or three lines) both start on their capitals
  (each is trimmed, like the Process rows; within 0.5px at 1920 and 1216px), and
  the buttons ("Case study", and "Live site" when the project has a `liveUrl`)
  follow the description in the same column, on its left edge. Whichever is taller
  (a one-line title, or the description and buttons) sets the header's height; the
  title has a descender's room under it (`padding-bottom`), so the photo is always
  one `--stack` below the taller of the two. Year and role are no longer on the
  home page (they are still on the case study).
- Tried and rejected: pinning the buttons to the title's baseline (title
  bottom-aligned) as in the Korr reference. That only works when the title is two
  lines tall; with a one-line title the description sat 40px or more above the
  title's capitals, and title, description and buttons read as unrelated.
- The buttons are small tinted pills (`.chip` in Work.module.css), quieter than
  the shared pill button; they fill with the ink colour on hover and focus. They
  are links inside the revealed header (`RevealItem`, not split), and their holder
  sits above the cover link (`z-index`) so they stay clickable.
- The whole frame is also a link for the mouse (`/work/<slug>`): clicking the
  photo or the title opens the case study. That cover link repeats the "Case
  study" button, so it has `tabindex="-1"` and `aria-hidden`: the button is the one
  real link for keyboard and screen readers. The cover is not inside the revealed
  text, because the text is rewritten while it animates.
- Hover (mouse only): "See more" follows the pointer over the photo, the photo
  pushes in slightly, and the title gets an underline (the title underline also
  shows on keyboard focus). On touch or with reduced motion, "See more" sits in
  the photo's corner all the time.
- Phones: title, description and buttons (left-aligned), then the photo.
- Under the last project, an "All work" pill (centred) opens the Work page.
- The "photo" can be a pastel panel instead. A project with
  `preview: { tone, brand }` in projects.ts (projects one and two have it) shows a
  flat soft colour with a made-up brand name faint in the exact middle, like a
  client's wordmark (Trap, 20% opacity: it reads as part of the colour), and the
  project's role and year fainter still in the top corners (Satoshi, 32%). The ink
  is fixed dark on the fixed colour (like the achievement cards, in both
  themes), so the faintness is a tint of the panel's own colour. The brand names
  (Fernhaven, Quillstone) are invented placeholders, not real clients: replace
  them. The panel appears wherever the project is previewed: this frame, the Work grid, the
  next-project link and the top of its case study. One component does it
  (`ProjectPreview`: panel when there is a `preview`, photo when there is not),
  and it fills whatever `Picture` it sits in. Its type and padding are sized from the
  panel's own width (container units), the one place type does not follow `--p`,
  because the same panel is a wide band on the home page and a small card in the grid.
  The panel is `aria-hidden` (the project's real title is in the heading or caption
  beside it; the brand name is decoration).
  Hover: "See more" and the underline still work; the photo's push-in has nothing
  to push on a flat panel. The case study's picture bands (`scenes`) are still
  photos.

The case study page (`/work/[slug]`) follows the order of Dennis Snellenberg's
case studies (format only; the wording and look are ours):

1. A big title (`--work-title`), then the facts in three columns: Role, Built
   with, Year. A soft label above each value, no lines. The facts and the story
   are set in from both sides by one column of the 12-column grid
   (`--inset` in case.module.css), so they read as a caption under the title.
2. One wide picture (5:3; 4:3 on phones) inside the page gutters, with a round
   "Live site" button (`LiveButton`) on its top edge near the right: a sixth of
   the circle above the edge. It is only drawn when the project has a `liveUrl`,
   leans toward the pointer (`useMagnetic`) and arrives a beat after the picture.
   It is a sibling of the picture, because the picture clips what overflows it.
3. The story, as three short columns set in like the facts (stacked on phones).
4. The picture bands (`scenes` in projects.ts): one full-width band per picture,
   edge to edge of the screen (the page's side padding is cancelled), touching
   each other. A band is either `framed` (the picture sits in the middle at 68%
   of the page width, with room above and below; about 790px tall at 1440px
   wide) or `full` (the picture is the band). A band's colour is the project's
   own `tone`; left out, it is a soft tint of the page colour that follows light
   and dark mode. The bands are the one place a colour block is used: they are
   the project's backdrop, not a divider.
5. A small, centred "Next project" teaser and the contact frame. The teaser is
   a label, the next project's title (underlined on hover), a modest picture
   (about 360px wide at 1280px, never wider than the page) and an "All work"
   button back to the Work section. One link covers the label, title and
   picture; the button sits outside it (it opens the Work page, `/work`). The
   next project wraps around to the first. Only space (one `--section-gap`)
   separates the teaser from the bands above: no line.

The project data is placeholder text until the real projects go in.

## Pages

Two pages of their own, after Dennis Snellenberg's About and Work pages (format
only). Both open with a big title in the case study's title style
(`--work-title`, trimmed to its capitals) and end with the footer; the title and
the first text reveal on load.

### `/work`: the grid

- Title "Work" with the number of projects small and raised after it, in the
  lighter grey (`Work(09)`, from `projects.length`).
- A grid of every project in `src/content/projects.ts`: picture (5:4, 3:2 on
  phones: always landscape), then the title with the year in brackets and in the lighter grey under
  it. Three columns, two at 1023px and below, one at 768px and below. Row gap
  follows the `--p` curve. Hovering a card pushes the picture in and underlines the
  title (the shared `.project-underline`). One link wraps the picture and the text
  (one tab stop); the revealed text is inside it, never the other way round.
- Six projects show first; "Show more" (the shared pill) adds six more and goes
  away when all are shown. Focus moves to the first new card (without scrolling),
  a screen-reader status says "Showing N of M projects", and ScrollTrigger is
  refreshed because the page got taller.
- Projects three to nine in `projects.ts` are generated placeholders, so the grid
  and the button have something to show. Replace them.

### `/about`: who I am, then the achievements

- Title "About", then the same text and portrait as the home page's About
  (`<Editorial standalone />`: the page supplies the heading and the space above,
  and the large paragraph reveals on load).
- Then "Achievements", a bento grid (`Achievements`, tiles defined in
  `src/content/achievements.ts`): soft coloured cards with dark text (kind, title,
  description, a line icon in a chip), dark tiles with abstract pictures, and plain
  grey tiles for rhythm. Twelve columns, three rows of equal height (a row is
  `100cqw / 4.6`, from the grid's own container, so every tile keeps its shape).
  Each tile is a `Picture`, so it rises in with the rest. The art and grey tiles
  are decorative (`aria-hidden`).
- At 1023px and below it is two columns (cards full width, pictures and grey tiles
  in pairs); at 768px and below only the cards remain, one per row.
- The card colours are fixed light tones with fixed dark text in both themes, like
  a printed card. The dark tile is lifted a little on the dark theme so its edge
  still reads.
- The two Google certificates (UX Design, Data Analytics) are real; their
  descriptions are a first draft. The third card says "Placeholder" on its face.
  No dates, grades or IDs are shown because none were given.

## The phone menu

At 768px and below the navbar's links are hidden, so a "Menu" text button
(`MobileMenu`, inside the bar) opens the pages full screen: About, Work, Let's talk,
set big, with a dot after the page you are on. Space and type only. The name, the
theme switch and "Close" sit in the same row as the bar, so only "Menu" turns into
"Close". It is only reachable at the top of a page, like the desktop links (the bar
scrolls away with the page).

- The overlay is a portal on `<body>`, not inside `.page`: `.page` has
  `will-change: transform`, so a fixed element inside it would be sized to the page,
  not to the screen. It carries its own `will-change: transform` for the same
  grayscale text.
- Open: `.page` is `inert`, scrolling is frozen (`lockScroll` in
  `SmoothScrollProvider`: Lenis stops and `<html>` gets `overflow: hidden`), and
  focus moves into the menu. Escape or "Close" closes it and returns focus to
  "Menu". Going past 768px closes it.
- Tapping a link plays the usual page transition from the open menu: the old
  snapshot the browser takes is the menu, so the window opens over it, dimmed. The
  menu is hidden only once that snapshot is taken (`TransitionLink`'s `onCovered`,
  run inside the transition callback with `flushSync`, before the route changes), at
  once and without a fade so the new page is never photographed with a half-faded
  menu. Tapping the page you are already on, or the name on the home page, simply
  closes it with a fade.
- The links rise out of their masks in CSS (`transform: none` at rest, AGENTS.md
  section 2).

## How it is built

- `--bar-h` (globals.css): the navbar is a fixed-height row, so the hero is
  `100svh - var(--bar-h)`.
- `--edge`: the one margin for the bottom of frames 1 and 4 (it equals the page
  side padding).
- Hero headline size (`--title`, Hero.module.css): the `--p` curve, with a phone
  floor of up to 15vw / 100px (the curve itself is only 32px on phones), and
  never taller than the frame allows. The vw floor is a documented exception to
  the "no raw vw typography" rule in AGENTS.md section 5.
- `.trim` (globals.css): cuts the empty space above a block's first line (down
  to the capitals) and below its last line (down to the baseline). Set `--L` to
  the block's unitless line-height and space trimmed blocks with `gap`, not
  margins. It uses Trap's measurements (`--font-asc`, `--font-desc`,
  `--font-cap`): ascent 0.75em, descent 0.25em, cap height 0.703em. If the font
  changes, re-measure with canvas `measureText` at 1000px
  (`fontBoundingBoxAscent/Descent`, and `actualBoundingBoxAscent` of "H").
- `.sans` (globals.css): the secondary typeface, Satoshi (`--font-2`), for
  supporting text; Trap keeps the headlines. Satoshi measures differently (ascent
  1.01em, descent 0.24em, cap height 0.719em: `--font-2-asc/-desc/-cap`), and
  `.sans` swaps those in for the three `--font-*` values, so a trimmed block set in
  Satoshi is written `trim sans`. It is on the text itself, not a wrapper, because
  custom properties inherit. Checked in the browser at 1064px: the hero lede's
  baseline is within 0.3px of the headline's, and in a Process row and a Work
  header the Satoshi and Trap capitals start on the same line (within 0.2px).
  Text that is not trimmed (chips, pills, the form's small text, the footer) just
  sets `font-family: var(--font-2)`.
- The About row uses `align-items: stretch`. The portrait wrapper has a 16:9 spacer
  (`::before`) as its minimum height and the photo fills it (`next/image` `fill`),
  so the row is as tall as the taller of photo and text, and the photo crops
  rather than distorts.

## Breakpoints (layout only; sizes come from `--p`)

| Width | Layout |
|---|---|
| 1024px and up | Hero lede beside the headline. Process: label, title and description in one row |
| 769 to 1023px | Hero lede drops under the headline, right-aligned. Process: the description drops under the title |
| 768px and below | Everything stacks, photo first. Process: label, title and description one under the other. Navbar links are replaced by a "Menu" button (the phone menu, above). |

Why the hero breaks at 1023px: the headline is 100px from about 670px up to
1024px, while the room beside it shrinks with the screen. At 1024px the clear
space between the headline and the lede is about half the headline size (52px).
Below that it gets tighter (34px at 1003px) and under about 950px the two
overlap. If the headline or lede copy changes length, re-measure that gap.

The `/contact` page keeps its own 1024px breakpoint because its details column
is narrow.

## Checked

Sections, checked at 1280x720, 1003x728 and 375x812: no lines or labels remain;
the gaps between hero, About, Process and Work are equal at each size; the About
text's capitals meet the portrait's top edge; the contact frame equals the screen
height; nothing scrolls sideways at 375px.

Work, re-checked at 1280x720, 1003x728 and 375x812: projects scroll normally,
and each fits within one screen at laptop sizes (title row plus photo).

The /work and /about pages, checked at 1064x728, 900x1000 and 375x812: the grid has
three, two and one columns; "Show more" adds the last three and moves focus to the
first; the bento keeps its shape at every width, its phone layout shows only the
cards, and nothing scrolls sideways.

Measured in the browser at 1908x967, 1536x864, 1440x900, 1280x720, 1100x800,
1024x768, 800x1000, 768x1024, 375x812, 320x700 and 812x375.

Hero only, re-measured for the lede change at 2560x1250, 1920x950, 1536x730,
1366x650, 1280x600, 1024x768, 1023x768, 1003x728, 1000x520, 932x430, 900x650,
820x700, 770x900, 375x812 and 320x700: the hero is exactly one screen at every
size, the headline and lede never overlap, and stacked, the lede ends 20 to 24px
above the screen edge. Every alignment
above is within 1px, the hero and the contact frame equal the screen height, and
nothing scrolls sideways at 320px.
