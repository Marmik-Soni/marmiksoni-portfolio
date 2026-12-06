# Page frames and alignment

The home page is a sequence of frames. Each one has a rule that holds at every
screen size, so nothing lines up "by luck" at one width and drifts at another.

## The frames

| # | Frame | Rule |
|---|---|---|
| 1 | **Hero** | Exactly one screen: the navbar row plus the hero. The headline sits at the bottom, and the end of its last line, descender included, is one `--edge` above the screen edge. Beside the headline (900px and up) the lede's last baseline is on the headline's last baseline; it takes the room the headline leaves, keeps a clear space of 0.4 of the headline's size, and wraps (balanced) into as many lines as that needs: two on a wide screen, three just under 1000px. Under it (899px and below) the lede's last line is one `--edge` above the screen edge, right-aligned, two lines on a tablet and three on a narrow phone. The two never overlap. |
| 2 | **About** | An opening paragraph in large type (the set-paragraph style, see "About and the set paragraph"), then a row with smaller text on the left and the portrait on the right. The text's first capitals meet the portrait's top edge. |
| 3 | **Process** | An intro line, then five steps, text only (no photos). Each row is a small step label, a big title and the description, all starting on the same top line (each is trimmed to its capitals). See "Process" below. |
| 4 | **Contact** | Exactly one screen, so at the end of the page nothing from the section above shows. The bottom row's lowest ink (the values' descenders) is one `--edge` above the screen edge, the same margin as the hero. |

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

### The footer curtain

Owner's pick, 2026-12-06: the footer ("Have a project in mind?") is a **charcoal slab,
`#1C1C1C`, the same in both themes**, and it **waits still at the bottom of the screen
while the page slides up and off it** ("like the footer was already there, stationary,
and just got revealed"). The reference (dennissnellenberg.com) has the dark slab and a
curved page edge but no curtain; the owner chose the curtain with a **straight** edge
(a curved edge and rounded corners were sketched and passed over). The accent is the
grey itself: no colour (blue, vermilion, violet were sketched first; the owner wanted
grey).

- **Why grey works in both themes**: it is dark on the light page (`#F4F4F3`), and a
  step lighter than the dark page (`#121212`). The footer carries its own tokens
  (`.footer` in `Footer.module.css`: `--canvas #1c1c1c`, `--ink #f4f4f3`, `--soft
  #a0a0a0`, `--rule`), so the pill, the labels and the focus ring inside it never flip
  with the theme. In the dark theme the About band (`--band`) is the same `#1c1c1c`.
- **How it is built** (`globals.css`, "Footer curtain"): `footer[data-curtain]` is
  `position: sticky; bottom: 0; z-index: 0`, and the `main` before it
  (`main:has(+ [data-curtain])`) is `position: relative; z-index: 1` with the canvas as its
  background, so the page covers the footer and the footer is uncovered from the bottom
  as the page's end passes. **Not `fixed`**: `.page` has `will-change: transform`
  (AGENTS.md §7), which makes it the containing block of fixed boxes and the footer
  would scroll away with the page. `main` is also as wide as the screen (`margin-inline:
  -px; padding-inline: px`, the same content box as before), or the footer would show in
  the 20px gutters. **The navbar is part of that covering layer too** (`.top` in
  `Navbar.module.css`: a wrapper with the canvas as its background, `z-index: 1`, as
  wide as the screen). The pinned footer fills the whole screen, the bar's strip
  included, and it paints over anything that is not positioned, so without `.top` the
  header was gone, replaced by a block of grey (the owner's report, 2026-12-06: it
  slipped past because the first checks only looked at the bottom of the page). The bar
  fades in with `opacity`, so the opaque layer is a wrapper and not the bar. **To check
  the curtain, sweep the whole scroll**: at each position, every point above the
  `main`'s bottom edge must hit the page and every point below it the footer
  (`elementFromPoint`); done on home, About, Work and a case study, in both themes, and
  on home at 375px: no leaks. Under `@supports selector(:has(*))`: without it the footer is the
  same slab in the flow. The space between the last content and the slab is
  `--section-gap` (it is a section; the `main`'s own bottom padding is replaced).
- **It must fit on one screen.** A pinned footer taller than the screen could never be
  uncovered from its top, so `Footer.tsx` sets `data-curtain="off"` (the footer then
  scrolls like any block) when its height is more than `innerHeight`: a phone on its side
  (700 x 360: footer 405px), or a page zoomed in far. Checked at 915x786 (footer 786),
  375x812 (812) and 700x360 (off).
- **Two quiet things, scrubbed with the scroll** (`CURTAIN`, `lib/motion.ts`; a
  ScrollTrigger on the `main` from its bottom edge at the screen's bottom to where the
  footer's own top would be, so it is exactly as fast as the wheel and has no clock of
  its own): the headline and button settle up from 40px below their place, and a black
  shade over the footer thins from 0.5 to nothing (the footer is never washed out).
  **The shade is off in the dark theme** (`display: none`): there the footer is `#1C1C1C`
  and the page `#121212`, and a shade darkens the footer to the page's colour so the
  edge vanishes while it passes. The rise ends with `transform: none` (AGENTS.md §2).
- **The headline's text reveal waits for the page's edge**, not for itself: a footer
  that sits still is "in view" from the first frame, so the usual `top 90%` trigger
  would play the reveal at page load, behind the page. `Reveal` takes `trigger` and
  `start`; the footer gives the `main` and `CURTAIN.revealStart` (`bottom 45%`), a
  little before the edge reaches the headline. The pill is not text and is never revealed.
- **Keyboard focus**: the browser thinks a pinned footer is already on screen, so a Tab
  into it would not scroll and the focus ring would sit under the page. `onFocus` on the
  footer slides to the end of the page (`glideToEnd`, `SmoothScrollProvider`) if the page
  still covers it.
- **Only the full footer.** The contact page's compact footer (the bottom row only) has no
  slab and no curtain: it is the page's own last row, not a frame. Pages that end in the
  full footer: home, About, Work and the case studies (each has `<main>` then `<Footer />`;
  keep the footer the `main`'s next sibling, the CSS relies on it).
- Not tried on a physical phone or in Safari (sticky inside a transformed `.page` is
  expected to be fine; checked in Chromium only).

### The footer's bottom row

Redone on 2026-12-04 after a reference footer the owner shared (two screenshots, a
wide one and a phone one; the format only, the words are ours). Small grey capitals
over a value, in groups (`Footer.module.css`, `.bottom`):

- **Desktop (769px and up)**: one row on the bottom margin. At the left, Copyright
  (`© 2026 Marmik Soni`) and Local time (`LocalTime`, the contact page's clock),
  `32px + 34px * --p` apart; at the right, Socials (LinkedIn, Bluesky, from
  `site.socials`), `20px + 21px * --p` between links. The three groups share one
  top and one bottom (measured: label tops equal and value bottoms equal at 1440,
  1920, 769px). Labels are `max(11px, 9.6px + 4.2px * --p)`, uppercase, 0.05em,
  `--soft`; values are the navbar's size (`17px + 3px * --p`) from about 1020px up and
  a little smaller below it (owner, 2026-12-06: "lil smaller in mobile"): `min(17px +
  3px * --p, 15.5px + 8.7px * --p)`, which is 15.5px at 320px, 15.7px at 430px,
  16.3px at 768px, and meets the navbar curve at `--p` 0.263 (no jump), weight 500, `--ink`;
  a link goes `--soft` on hover (it used to be the other way round: the whole row
  was grey). The links keep their soft magnetic lean. The gap from label to value is
  `10px + 14px * --p`.
- **Phone and small tablet (768px and below)**: the socials come first, full width,
  then a hairline (`--rule`, as in the reference), then Copyright at the left edge
  and Local time at the right edge, each text left-aligned inside its group. Done
  with `flex-direction: column-reverse`, so the markup stays in the desktop order.
  The space above and below the line is one `--space` (`28px + 20px * --p`). Checked
  at 768, 390 and 320px: no overflow, and the two lower groups are 32px apart at
  320px.
- **The contact page** has the same bottom row (Copyright, Local time, Socials),
  with the same phone layout and line, but no headline or button (`<Footer
  compact />`: the page itself is the call to action). It first had only Copyright;
  the owner asked for the full row (2026-12-04), as on the reference's contact page.
  The details column beside the form repeats the time and the socials (the reference
  does the same); the owner chose to keep both (2026-12-04). **Stacked (below 768px)
  the page has one left edge**: the form and the footer both sit on the headline's
  edge (`--e`; `.footerCompact` has `padding-left: --e - --px`, as `.form` has a
  margin), and the space from the form to the footer's first label equals the old
  form-to-details gap (`.main` bottom padding `16px + 138px * --p`, which with the
  footer's top padding of `32px + 32px * --p` makes the row gap of `48px + 170px *
  --p`). The owner called the footer "awkward and out of place" at 700px, where it was
  49px left of everything above it and the gap was double. **Room under the row**
  (owner, 2026-12-06, "the bottom elements need breathing space desperately"): the
  compact footer's row has `max(0px, 36px - 240px * --p)` more under it than the
  margin, so a phone has 46px under the last line (52px at 320px, where the margin is
  20px), fading to nothing by about 770px (at 1440px it is the margin, as before). The
  home page's footer is a frame of its own and keeps the margin it shares with the
  hero.
- **Stacked, the details column moves into the footer** (owner's idea, 2026-12-04:
  "move the reach me section horizontally next to the socials ... links stacked
  vertically"). Below 768px `.aside` is `display: none`, and the compact footer gets a
  "Reach me" group (the email address, `EmailLink`, and Intro Call, `MagneticLink`,
  one under the other) that is hidden at every other width (`.reach`). `.bottom`
  becomes a grid of two shared columns, `minmax(min-content, 1fr)` and `minmax(
  min-content, auto)`, with `.meta` and `.connect` as `display: contents`: row one is
  Reach me | Socials (its links also stacked), then the hairline, then Copyright |
  Local time, so each pair lines up with the one above. The hairline is drawn by the
  two row-two groups' `border-top` (no grid gap: the column space is the second
  column's `padding-left: --space`), so it is one unbroken line from edge to edge.
  The first column never goes narrower than the email address; at 320px the second
  gives way and the time breaks onto two lines. From 768px up, nothing changed: the
  details stay beside the form and the footer is as before. Checked at 700 (all edges
  69px, line 69 to 680px), 390 and 320px (no overflow), 768, 1440, and the home page
  footer, which is unchanged. The page has one Reach me at every width.
- The local time is empty until the browser fills it in (the page is prerendered),
  so `.value` has a minimum height of one line and the row does not jump when it
  appears.
- Labels' words live in `site.footerLabels` (`site.ts`). "Version" and "2022 ©
  Edition" in the reference had no equivalent here, so the first group says
  Copyright.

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
one after another in normal scroll: nothing pins, steps or snaps. **Redone on
2026-12-04** (the owner's proposal after a reference page with a text column at
the left and its two pictures at the right, "consider the two photos as one"; then
twice rejected as "not balanced" in its title-on-top forms; the owner picked this
one from four sketches): **one wide photo at the left, across the first eight of
the twelve columns, and a text column at its right, in the last four: the title at
the top, its capitals level with the photo's top edge, and the description with the
two buttons at the bottom, the buttons' bottom edge level with the photo's bottom
edge**. Before it was a header (title at the left, description and buttons at the
right) over a photo as wide as the page (5:2), then the title over a photo at the
right with the text at its left. The photo is **16:10** (the reference's pair
measures 518 by 325, 1.59:1) on screens, and 3:2 (the shape of the pictures
themselves) on phones. The gap between projects follows the `--p` curve, and the
section keeps a `--m * 2` margin before the contact frame. Use landscape images
with the subject near the middle.

- **Title**: `--work-title * 0.7` (77px at 1440px wide, 103px at 1920px, 42px at 770px,
  29px on a phone; 0.75 for the first version), trimmed to its capitals and baseline
  with a descender's room under it. `--work-title` itself is unchanged: the case
  study's next-project link and the 404 still use it at full size, so the home page's
  version is a ratio of it in `Work.module.css`, not a new token. It is the first
  thing in the text column, so a short title like "Project One" fits one line down to
  about 770px and a longer one wraps (balanced) rather than overflowing.
- **Body**: a 12-column grid (`.body`, `align-items: stretch`). The photo is columns 1
  to 8 (`grid-row: 1`); the text column (`.aside`) is columns 9 to 12 with one more
  gutter of left padding between it and the photo. The markup has the text first, then
  the picture, so a screen reader reads the heading before the image and a phone
  stacks title, text, photo with no reordering; the grid places the photo first on
  wider screens. The column is as tall as the photo and `justify-content:
  space-between` puts the title (its own `Reveal`) at the top and the description and
  buttons (`.details`, a second `Reveal`) at the bottom; `gap: var(--stack)` is the least
  space between them. The title is trimmed, so its capitals sit on the photo's top
  edge, and the chips' bottom edge is the photo's bottom edge (measured at 770, 1006,
  1440 and 1920px: equal; the photo stays 16:10 at all of them). The description
  (`tagline` in projects.ts, written to run two or three lines, at most 26em wide) is
  trimmed too. **Why the text is anchored at both ends**: with the text in one block
  at the top, the column was 140px of text beside a 500px photo and a void under it
  (the owner: "still" not balanced, 2026-12-04). If a title ever wraps to three lines
  at 770px and the column outgrows the photo, the photo grows taller than 16:10
  rather than the text overflowing; use short titles.
- Tried and rejected: pinning the buttons to the title's baseline (title
  bottom-aligned) as in the Korr reference. That only works when the title is two
  lines tall; with a one-line title the description sat 40px or more above the
  title's capitals, and title, description and buttons read as unrelated.
- The buttons are tinted pills (`.chip` in Work.module.css), quieter than the shared
  pill button; they fill with the ink colour on hover and focus. Made bigger at the
  owner's request (2026-12-04): text `14.5px + 5.5px * --p` (17px and 43px tall at
  1440px, was 14.5px and 35px), padding .65em 1.2em. In the narrow band just above the
  stacking point (about 770px) the two pills no longer fit on one line in the 222px
  column and sit one under the other; the column still ends at the photo's bottom. They
  are links inside the revealed description block (`RevealItem`, not split), and their holder
  sits above the cover link (`z-index`) so they stay clickable.
- The whole frame is also a link for the mouse (`/work/<slug>`): clicking the
  photo or the title opens the case study. That cover link repeats the "Case
  study" button, so it has `tabindex="-1"` and `aria-hidden`: the button is the one
  real link for keyboard and screen readers. The cover is not inside the revealed
  text, because the text is rewritten while it animates.
- Hover (mouse only): "See more" follows the pointer over the photo, the photo
  pushes in slightly. The title does nothing on hover: the owner found the underline
  that used to draw under it "super ugly" and had it removed (2026-12-04), here and
  on the case study's next-project teaser, so `.project-underline` and `data-project`
  are gone; don't bring either back. On touch or with reduced motion, "See more" sits
  in the photo's corner all the time.
- Tried and rejected on the same day: the title over a photo at the right with the
  description at its left, first with the buttons at the top and then at the bottom
  (the owner: not balanced, twice). The two other sketches they saw and did not
  pick: all text in one block at the left with the photo at the right (B), and the
  photo first with the title and description underneath (C).
- Phones (768px and below): title, description and buttons (left-aligned), then the
  photo across the page, each one `--stack` apart (the title's baseline to the
  description's capitals is one `--stack`, the same as the desktop minimum). The body
  is a column there and must have `align-items: stretch`: the photo has no width of
  its own, and with the desktop `start` it collapsed to nothing (caught at 700px).
  `.aside` also drops its left padding there.
- Under the last project, an "All work" pill (centred) opens the Work page. It is
  a `PillLink`: it leans toward the pointer like the footer's "Let's talk" and has
  no reveal of its own (a masked reveal clipped the pill's top edge as it rose, and
  would clip the lean).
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
  Hover: "See more" still works; the photo's push-in has nothing
  to push on a flat panel. The case study's picture bands (`scenes`) are still
  photos.

The case study page (`/work/[slug]`) follows the order of Dennis Snellenberg's
case studies (format only; the wording and look are ours):

1. A big title (`--work-title`), then the facts in three columns: Role, Built
   with, Year. A soft label above each value, no lines. The facts and the story
   are set in from both sides by one column of the 12-column grid
   (`--inset` in case.module.css), so they read as a caption under the title.
   **The "Live site" button (`LiveButton`) is at the right end of that row**, in
   the third column: its right edge is the story's third column's right edge (so
   the space at its right equals the first fact's at its left: 115px each side at
   1440px) and its centre is the facts' vertical centre (measured: equal). It is
   the site's small chip (`components/Chip`, shared with the home page's Work
   frames), not the big round ink circle that sat on the picture's top edge before
   (the owner: "not what we are looking for, use our buttons", 2026-12-04). It is
   only drawn when the project has a `liveUrl`, leans gently toward the pointer
   (`useMagnetic`, `MAGNET.gentle`) and arrives after the facts' lines. It is not
   marked for the text reveal (its mask would clip the lean). At 770px it still
   fits beside "Year" with room to spare (no overlap down to there); on phones the
   facts stack and the chip goes under them on the same left edge, one fact-gap
   below the last.
2. One wide picture (5:3; 4:3 on phones) inside the page gutters, with nothing on
   its edge.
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
   a label, the next project's title, a modest picture
   (about 360px wide at 1280px, never wider than the page) and an "All work"
   button back to the Work section. One link covers the label, title and
   picture; the button (a magnetic `PillLink`, not revealed) sits outside it and
   opens the Work page, `/work`. The
   next project wraps around to the first. Only space (one `--section-gap`)
   separates the teaser from the bands above: no line.

The project data is placeholder text until the real projects go in.

## Pages

Two pages of their own, after Dennis Snellenberg's About and Work pages (format
only). Both open with the shared page title (see "Titles" next) and end with the
footer; the title and the first text reveal on load.

### Titles: one for every page

The owner noticed that on the reference every page's title has the same size, the
same left edge and the same top, and asked for the same here (2026-12-04). So the
title is one class, `.page-title` in `globals.css`, used by `/work`, `/about`,
`/contact` and the case study's name; a page adds only its own wrapping width
(`max-width`, `text-wrap: balance`), never a size, margin or `--L`.

- **Size**: `--page-title`, about 80% of the reference's headline curve. Held between
  28px (320px wide) and 34px (from about 375px) so "Creating next level" is one
  line on a phone. Weight is `--wght`, `letter-spacing: -0.035em`.
- **Top**: `--page-title-top` (`180.47px + 184.34px * --p`) is where the capitals
  start. Each page's `padding-top` is that minus `--bar-h`, so the capitals land
  on it however tall the bar is. The title is `.trim`med (`--L: 1.04`), so what is
  placed is the capitals and the baseline, not the line box.
- **Left edge**: `--e` (`24.85px + 384.51px * --p`, within 12px of the measured
  reference at 1064, 1440 and 1920px) is the text edge. `.page-title` pulls the
  title in by `--e - --px` and out by `0.05em` (the "T" and "I" side bearing, so
  the letters, not the box, are on the line). On the reference the indent is
  `0.16vw` from about 1100px, `0.12vw` on tablets, 20px on phones: here the one
  curve is used from 561px up. **At 560px and below `--e` and `--c` are `--px`**
  (20px), as on the reference's phones.
- **Cards and hairlines** sit at `--c` (`8.46px + 203.1px * --p`), outside the text
  edge, as on the reference (its cards at 46px and its title at 92px at 768px).
  `--c` and `--e` are global, so `/work`, `/about` and `/contact` no longer define
  their own.
- **The case study's name** is the same title a step larger: `--page-title * 1.143`
  (the reference's project titles are 100.8px where its page titles are 88.2px).
  Its left margin takes the `0.05em` from the page-title size, not its own, so the
  edge is exactly the other pages'. Its top is the same `--page-title-top`. (Before,
  it was far larger and started higher.)
- **Left alone on purpose**: the home page's hero headline and the 404 page's title.
  Both sit at the bottom of a screen, like a hero, so they are not page titles.
- Measured (cap top / baseline / left, 1440x900): Work, About and Contact are all
  `267.9 / 395.0 / 213.6`; at 1920 `315.6 / 485.4 / 315.2`; at 1064 `229.8 / 323.9 /
  132.5`; at 768 `204.1 / 275.5 / 77.7`; at 375 `180.3 / 241.1 / 18.3` (About's
  baseline is lower on a phone only because its title wraps to three lines). The
  case study's name has exactly the same left edge (213.6 at 1440, 77.7 at 768,
  18.3 at 375) and its capitals are within 1px of the others' (267.2 at 1440).

### `/work`: the list and the cards

Laid out like the reference Work page, measured the same way as `/contact`: at
1064, 1440 and 1920px and fitted to `min + (max - min) * --p`. Its text edge and
its headline fit are the same as the contact page's (`--e` is `24.85px + 384.5px *
--p`, the headline `33.8px + 109.1px * --p`), which is why the two pages line up.

- **Title** "Creating next level / digital products": two lines, with an explicit
  line break. **It is the contact page's title too**: one size and one place, the
  tokens `--page-title` and `--page-title-top` in `globals.css` (the two pages used
  to differ: the contact headline was the reference's full size and started about
  90px higher; the owner found the Work title's place "super clean" and asked for
  the same on the contact page). `--page-title` is about 80% of the reference's
  headline curve (`27px + 87.3px * --p`; the reference's was `33.8px + 109.1px *
  --p`). Under that curve the size is held between 28px (320px wide) and 34px (from
  about 375px), so "Creating next level" is one line at every width: at 320px
  34px would wrap it to three lines with "level" alone.
  Its capitals start `--page-title-top` = `180px + 184px * --p` down the page
  (measured), so each page's `padding-top` takes the bar off that. The `{' '}`
  before the `<br />` keeps the
  accessible name "Creating next level digital products" (a break alone joins the
  words).
- **Two distances from the screen edge** (global, see "Titles"): `--e` to the text
  and `--c` (`8.5px + 203px * --p`) to the table's hairlines and the cards. The
  hairlines run wider than the text by `--inset` (= `--e - --c`) on each side; the
  thumbnails sit in that band. On phones (560px and below) both are the page
  padding; on tablets they follow the curve, so the title is indented there as on
  the reference.
- **Layout buttons** (two round buttons, list and grid; `--pill-h`: 68 / 73 / 81px
  at 1064 / 1440 / 1920, and 54px at 375). The one in use is filled, like a hovered
  pill. They show **at every screen size**. (The reference hides them on a phone,
  where it shows only its cards and filter pills; ours were hidden below 1024px
  until the owner asked for them everywhere.) The reference has them at the right
  end of a row under the title, opposite its filter pills (All, Design,
  Development), which were taken out on request (there is nothing to filter yet).
  Alone, that row left them floating between the title and the table, so they now
  sit **on the title's row**: their bottom edge on the title's last baseline, their
  right edge on the table's right text edge (`--e` from the right, as in the
  reference). The title is trimmed to its baseline, so the bar's margin-top of
  `-var(--pill-h)` lifts the buttons onto it (measured: within 1px of the baseline
  at 800, 1064, 1440 and 1920).
- **On a phone (560px and below)** the title fills its row, so the buttons go
  under it, at the left, `56px + 58px * --p` below its baseline (the reference's
  distance for its row of pills), with `32px + 60px * --p` between them and the
  first card or row. `--stack` is the flag that switches this (1 on a phone, 0
  otherwise; the rest is still sized from `--p`).
- **The years end on that same line**: in the list, the Year column and its
  header are right-aligned (`justify-self: end`), so the years, the "YEAR" label
  and the layout buttons all end at the same x (1223px at 1440, measured). The
  column is still 5.5% wide. This moves the years about 11px right of the
  reference, where they are left-aligned.
- **Gaps from the baseline**: the switch keeps the reference's distance to what it
  controls, now measured from the title's baseline: `84px + 69px * --p` down to
  the table's labels (116px at 1440) and `119px + 85px * --p` down to the first
  card (these are the desktop fit, kept as the curve runs down to tablet widths, so
  nothing jumps at 1024px).
- **Which layout opens**: `data-view` on the index is `auto` until the visitor
  chooses, then `list` or `grid`. `auto` is the list from 1024px and the cards
  below it, as on the reference, decided by CSS so the first paint is right on every
  screen (no jump after the page loads). Which button looks pressed comes from
  `useSyncExternalStore` on the same media query (the server says desktop; the
  browser corrects it as it loads).
- **List** (1024px and up, the default): a header row (small capitals in the
  lighter grey: Project, Location, Role, Year), then one row per project between
  hairlines: a small picture in the band left of the text, the name large, and the
  rest in the secondary typeface. The columns are 42.6%, 24.7%, 27.2% and 5.5% of
  the width between the two insets (the same fractions at every width measured).
  A row is `76px + 67px * --p` tall with its text centred. With a real pointer the
  row under it stays dark and the others step back to the lighter grey.
- **Compact list** (below 1024px, once the list is chosen): no header row and no
  location, as there is no room for columns. A row is a picture
  (`64px + 100px * --p` wide, 4:3), the name with the role under it, and the year
  at the right (flush with the buttons above), between hairlines, with
  `14px + 14px * --p` above and below. Measured: 77px tall at 375, 92px at 800.
- **Cards**: two across (the reference's size: each picture about 40% of the
  screen wide with a fitted gap, `15 / 16` tall), the name under each, then the role and the year on one
  line (the year starts 70% across). One column and 3:2 landscape at 768px and
  below (no tall photos on phones). The cards open first on phones and tablets.
- **Same markup for both**: one `li` per project, whose `data-view` parent decides
  how it is laid out, so the pictures are the same elements in both layouts and can
  be moved between them (see "Layout switch" in `docs/TEXT_REVEAL.md`). The
  Location column reads "Placeholder" for every project and the "Role" column is
  the `role` field: the reference's "Client" and "Services" columns have no data
  here, so they are not invented.
- One link wraps each row or card (one tab stop); the revealed text is inside it,
  never the other way round. The row itself is the reveal's root, so each row's
  text rises as it scrolls into view.
- Six projects show first; "Show more" (the shared pill) adds six more and goes
  away when all are shown. Focus moves to the first new row (without scrolling), a
  screen-reader status says "Showing N of M projects", and ScrollTrigger is
  refreshed because the page got taller (not on first render: refreshing while the
  reveals are still being set up threw).
- Projects three to nine in `projects.ts` are generated placeholders, so the list
  and the button have something to show. Replace them.

### `/about`: a title, a portrait, the achievements

Rebuilt on 2026-12-04 after Dennis Snellenberg's About page (format and
proportions only; the wording is the owner's and the photo is theirs). It
replaced the first version, which had the home page's About text and a bento
grid of achievements. Measured on the reference at 1064, 1440 and 1920px wide
(and looked at in between, at 900, 768, 375) and fitted to `min + (max - min) *
--p` by least squares, like `/work` and `/contact`; the CSS comments carry the
numbers. `about.module.css` and `components/Achievements`.

- **Title**: two lines, the owner's first sentence ("I help brands stand out / in
  the digital era", `aboutTitle` in `src/content/about.ts`; `aboutIntro` on the
  home page is built from it, so the two never drift apart). The same size and
  place as the work and contact titles (`--page-title`, `--page-title-top`).
  Measured, its last baseline is where theirs is (485.4px at 1920).
- **Hairline and mark**: under the title, a hairline from the text edge (`--e`) to
  the same distance from the right, with a solid circle (ink on the canvas; the
  reference has a blue globe, we have no accent colour, so an arrow pointing down)
  centred on it, its right edge half its width in from the line's end (a fifth on
  phones). The circle is `0.12 x` the screen width in the reference: 173px at 1440
  (`105.2px + 135.3px * --p`, never under 120px). The line draws in from the left
  (a CSS animation on a pseudo-element, no transform left behind), and the circle
  is a `Picture`, so it rises with the others. Baseline to hairline is
  `100.4px + 74.9px * --p` (139px at 1440), but never less than half the circle
  plus 24px, so the circle clears the title on a phone.
- **Text and portrait**: a grid of five columns (room, text, room, portrait,
  room). The text starts at `--e` (the same edge as the title), the portrait runs
  from `--photo-l` (`195.7px + 684.5px * --p`) to `--c` from the right edge
  (`8.46px + 203.1px * --p`), 20:27 (the reference's 1:1.35: 786 x 1061px at
  1440). The text's first capitals meet the portrait's top edge (within 1px at
  1440). The hairline-to-portrait space is `107.9px + 65.3px * --p` (141px at
  1440). A small arrow sits left of the first line, on the capitals' middle, at
  `--c`. The paragraphs are Satoshi at the body size (`14.19px + 6.25px * --p`,
  the contact details' size), `1.66` leading, trimmed and spaced with `gap`
  (2.1em): the intro's second sentence, the lead and, in the lighter grey, the
  aside (`aboutIntroRest`, `aboutLead`, `aboutAside`; all the owner's words).
- **The portrait** is the square photo, cropped to 20:27 (4:5 when stacked) with
  the person a little right of centre in the frame (`object-position: 75% 50%`),
  so he has room on the side he looks to. The file is 1024px square: at 1920px the
  frame is 1397px tall, so the photo is enlarged (about 1.4x) and a bigger original
  would be sharper there. The reference's photo also drifts as it scrolls
  (parallax); this one does not.
- **The photo ends where the band begins**, with no space between, as in the
  reference.
- **Achievements band**: a full-width band (`--band`: `#e8e8e6`, `#1c1c1c` on the
  dark theme) with the heading "Achievements" at `--c` and three columns. Each
  column is a small line (what kind of recognition it is), a hairline (`--rule`),
  a title and a description. The reference numbers its columns "01 02 03"; the
  owner dislikes number labels, so the line says "Professional Certificate" (or
  "Placeholder"). Spaces were measured against the reference's *height* (it sets
  them in vh): top `107.9px + 65.3px * --p`, heading to columns `71.9px + 43.5px *
  --p`, bottom `143.9px + 87px * --p`; the columns' gap is `10.9px + 121px *
  --p`. Heading is 80% of the reference's (like the title): `21.5px + 39.8px *
  --p`, never under 24px.
- **Stacking**: the text and portrait stack at 768px and below (text, then the
  portrait full width, 4:5; the text keeps its indent, the portrait its margin, as
  on the reference at 768px). The achievements go to one column at 560px and
  below. On phones (560px and below) `--e` and `--c` are the page padding.
- The two Google certificates (UX Design, Data Analytics) are real; their
  descriptions are a first draft. The third column says "Placeholder" on its face.
  No dates, grades or IDs are shown because none were given. The bento grid
  (cards, dark art tiles, grey tiles) is gone, but it is in git history (commit
  `ca649c8`) if the owner wants it back.

### `/contact`: the form and the details

Positions and sizes were measured on a reference contact page (Dennis
Snellenberg's; method only, the look and wording are ours) at five widths, then
fitted to `min + (max - min) * --p` by least squares. Everything below follows
from those fits; the CSS comments carry the numbers.

- **Columns** (`contact.module.css`): a grid of its own. The headline and the form
  share a left edge (`--form-l`, which is the global text edge `--e`: 217px at
  1440), the form ends at `--form-r` (900px), the details start at `--aside-l`
  (1116px). All three are distances from the screen edge, so the first two columns
  subtract `--px`. The fits are within 12px of the measurements. The headline may
  run on into the gap before the details (`grid-column: 2 / 4`). **The details
  stay in their column on the right down to 768px**, as on the reference, which
  keeps them there on a tablet too (the owner pointed this out, 2026-12-04; a
  first version stacked them at 1024px, as a row of four). At 768px the column is
  180px wide at the grid's 1fr and the email address (about 150px) fits; at about
  745px and below it would not, so below 768px (a phone, and the 700px width
  checked) everything is one column: headline, form, details. Stacked, the form
  and the details keep the headline's indent (`--e - --px`; nothing on a phone)
  and (until the same day's footer change, see "Stacked, the details column moves
  into the footer") the details lay in two columns instead of one tall column. The
  details are three: the "Right now / Available
  for new opportunities" block was removed at the owner's request (2026-12-04). Note the emulated viewport reads a
  pixel off, so 767px still shows the side-by-side layout in the preview; real
  browsers switch at 767. The labels are the `details` keys in `contactCopy.ts`
  ("Elsewhere" was renamed "Socials").
- **The details links lean gently toward the pointer** (`MagneticLink`, and
  `EmailLink` for the address; `MAGNET.gentle` = 0.2, the owner asked for "a gentler
  magnetism"; about 15px at the end of the email address). Their reveal masks clip,
  so `.aside .reveal-line-mask` has 16px of room at each side and 6px under (padding
  with a matching negative margin, so nothing moves; none at the top, where negative
  margins would collapse between lines). The links are `inline-block` with
  `line-height: 1.25` so the underline stays where it was. The footer's copies of the
  email and Intro Call lean the same way (`.link` is the footer's own class). On a
  phone the whole column is gone: the footer shows all of it, once (see above). From
  768px up (the column beside the form) it stays, as chosen.
- **Copying the email address morphs** (`EmailLink`, `EmailLink.module.css`; the
  owner's request, 2026-12-04): a click copies the address (without the clipboard,
  or if it fails, the `mailto:` opens) and the address trades places with "Copied to
  clipboard", then trades back after `COPY.hold` (1.8s, `lib/motion.ts`, so the note is fully
  on show for about 1.4s). One curve, the Send button's `cubic-bezier(.65, 0, .35, 1)`,
  **0.4s each way** (first 0.7s and 2.8s; the owner asked for both quicker and
  shorter, 2026-12-04): the box (and so
  the underline) eases from one text's width to the other's (150px to 140px at 768px;
  set in pixels by a layout effect for the move, kept while the note shows, then back
  to `auto`); the address drifts up 0.22em and fades while the note rises into place,
  its fade starting 0.09s later so they overlap. The address is the only text in the
  flow (the note is absolutely placed, not selectable, `aria-hidden`; a live region
  announces the copy), so with no script the link is exactly the address's width. At
  rest neither text has a transform. With reduced motion it swaps at once. Checked by
  pausing the transitions and setting `currentTime` (the preview page is hidden, so
  they do not run on their own): at 200ms the address is at 0.50 and the note at 0.09
  opacity, at 300ms 0.07 and 0.57, and by 400ms the note is at 0.95 (full by 490ms);
  the box goes 150px, 145px at 200ms, 140px at 400ms. In a real run it switched back
  1.81s after the copy and the box returned to `auto` width.
- **The headline is the work page's title** (`--page-title`, `--page-title-top`:
  see "/work"): the same size and the same place, trimmed (`.trim`, `--L: 1.04`)
  to its capitals and baseline. Measured, its last baseline is where the work
  page's is at 800, 1064, 1440 and 1920px (323.9px at 1064, 485.4px at 1920) and
  the capitals are within 1px of `--page-title-top`. The form keeps the distance
  from the headline's baseline to its first line that the reference gave:
  `57px + 199.5px * --p` (114px at 1064, 158px at 1440, 210px at 1920; the header's
  `padding-bottom` makes up the part that was the room under the old, untrimmed
  headline), so the form and the details start about 59px lower at 1440 than they
  did.
- **The details hang from the form's first line**: the first label's capitals sit on
  that line (the aside is pulled up by the space above them), so the label and the
  top hairline start together.
- **One unit, `--u`** (`ContactForm.module.css`): the size of the question and of
  the answer, `18.45px + 8.97px * --p` (18.5px on a phone, 21.0px at 1064px, 22.9px
  at 1440px, 25.3px at 1920px; within 0.3px of the reference). Everything else is
  a multiple of it, as measured: a row is 7.2u tall, the question's baseline to
  the answer's capitals 1.36u, the step number 0.6u (Satoshi, `letter-spacing
  .05em`) in a 2.75u column, the Send button the site's pill (see below), the
  message box 4.8u when empty (three lines at line-height 1.6; the reference's is
  12.8u, eight lines; see below).
- **Equal space above and below every row**: the step number, the question, the
  answer and the error text are all `.trim`med (`trim`, plus `sans` on the Satoshi
  ones), so the space from a line to the capitals under it is exactly the row's
  padding (2.2u), and so is the space from the last baseline to the next line.
  The number's capitals are on the question's capitals (both columns start at the
  row's content edge). `.body` is a flex column because trims are negative
  margins, and a block parent would collapse them between siblings. The error's
  gap is `padding-top`, since a trimmed block takes no margins of its own.
  Measured at 1064, 1440 and 1920px, with and without error messages: top and
  bottom padding within 0.2px of each other, rows 7.2u (8.6u with an error line).
- **The lines never react.** Focus does not draw, thicken or colour a line, and
  errors only colour their own text. The one sign of where you are is the step
  number going from the lighter grey to full ink; and once an answer is typed its
  question steps back to the lighter grey so the answer stands out
  (`:has(.input:not(:placeholder-shown))`; every input has a placeholder for this).
- **The Send button is the site's pill, magnetic, and never changes size**
  (the owner's requests, 2026-12-04, after several tries). It first hung on a
  closing line at the right; then a small pill centred under the form ("super
  imbalanced"); then a full-width pill ("wide and not magnetic"); then a big round
  ink circle with a progress ring, which the owner "absolutely hated" while liking
  its position. A first pill version also changed width as it worked (closing to a
  round spinner, opening wider for the result); the owner said: "we do not increase
  the width of the button... the text and loading state inside it may change". Now it
  is the shared pill (`pill.pill`: outline, fills with ink on hover and focus,
  `useMagnetic(MAGNET.strong)`) on the form's right edge. **The note ("* Required",
  then the thank-you) is on its own line below the button, on the answers' left edge,
  at every width** (the owner asked on 2026-12-06 for a more balanced place on phones
  and other screens and picked this from three sketches: under the button at the right,
  beside it on tablets and above it on phones, or below it at the left). Beside the
  button it had only 56 to 114px on a phone, so "* Required" wrapped at 320px and the
  thank-you onto two small lines. Now it is one line at 320px (59px for "* Required",
  about 194px for "Thanks, Marmik. I'll respond soon." in the 229px available); the
  gap from the button's bottom to the note is 1.1u (`.send`'s `gap`), and the note is
  0.7u, the error text's size. No closing line. The space from the last answer's
  baseline to the top of the button is `--send-gap` = 2.4u. A send-failure notice, when
  there is one, sits under the row on the answers' edge (`.after`).
  **What is inside changes** (`data-phase` on the button, from `ContactForm.tsx`; CSS
  in `ContactForm.module.css`, one ease `cubic-bezier(.65, 0, .35, 1)`, 0.5s). Each
  state is a `SendLayer`: laid over the same place, centred, crossfaded (the one
  coming in waits 0.14s so they overlap). The width and height come from a hidden copy
  of "Send message" (`.ghost`, the only thing in the flow), so no state can change
  them (measured at 1006px: 198 x 55px in all four states, in the real flow too; at
  390px 186px).
  - `idle`: "Send message", or "Try again" after a failed try. The outline pill.
  - `sending`: a small spinner (a faint ring with a short arc turning) and "Sending…";
    the button fills with ink. It is `aria-disabled` (not `disabled`, so focus stays
    on it) and `handleSubmit` ignores it.
  - `sent`: still filled; a tick drawn in (`stroke-dashoffset` on a `pathLength="1"`
    path) and "Delivered". The form is **not replaced by a thank-you page** (owner,
    2026-12-04: "I do not like this message delivered state of the page"; don't bring
    it back). It was first left exactly as typed with only the button changing; on
    2026-12-06 the owner asked for more ("both of the above and we transition the
    form emptying, text being replaced by placeholder text"). They first got a fade
    out and in, then asked for "the text reveal style transition, like a roll where
    text changes from message to placeholder", and the same for "* Required" and the
    thank-you, both ways. So after a delivery **text rolls**, always upward, the way a
    reveal moves (`REVEAL`'s short drift `from` 80%, ease and fade; only the landing is
    shorter, `SEND.roll`, lib/motion.ts: this is feedback, not an entrance; see
    "The form's roll" in `TEXT_REVEAL.md`):
    1. **The note rolls.** "* Required" drifts up and out of its mask while the
       thank-you rises in from below ("Thanks, {first name}. I'll respond soon." in full
       ink; `copy.sent.body`; no name, or one that looks like anything but a name, gives
       "Thanks. I'll respond soon."; `plainFirstName`). Back to "* Required" the same
       way, once something is edited. CSS only: two spans in one grid cell behind a mask
       (`.hint`), `data-state` `on | in | out | off` and four keyframes (`note-rise`,
       `note-appear`, `note-leave`, `note-vanish`: position and fade on their own
       clocks, the numbers handed in as `--roll-*`). Resting values are the plain ones
       (no transform at rest, measured).
    2. **The answers roll** (`rollAnswers.ts`), `SEND.clearDelay` 900ms after
       "Delivered" (the tick is drawn by then): in every answer that has something in
       it, the typed words drift up out of their mask (0.5s `power2.inOut`, fading in
       0.32s) while the placeholder rises into the same place (1.0s `REVEAL.ease`,
       `REVEAL.fade` 0.45s, starting 0.15s later so the two cross), line by line
       (`REVEAL.stagger`) and row by row (0.07s). Answers left empty do not move. A
       field's own text cannot be moved, so each gets a copy laid over it for the
       length of the roll (`.roll`, split with SplitText behind the site's own line
       masks, the type read from the field's computed style); the real field is emptied
       at once with its text and placeholder hidden (`data-rolling`), and when the roll
       ends the copy goes and the real placeholder shows. **Nothing jumps**: the new
       line comes to rest exactly where the typed text started (measured at 1440: 646px
       and 1304px, before and after), and with the copy held over the real placeholder
       the two coincide. The message box closes over the same time (0.9s, the form's
       ease) to its empty height, **measured** and not assumed (on a phone its
       placeholder wraps to two lines): from its height in pixels now, since `auto`
       cannot be moved between (184px to 37px at 1440; 119px to 59px at 390).
       Measured with the pane in front at 144Hz: 204 frames over 1.4s, none longer than
       8ms. With reduced motion the answers are simply emptied.
    3. **Typing cancels it.** Anything typed (`handleInput` sets `edited`; the effect
       runs again and its cleanup kills the timeline, removes the copies and releases
       the box's height): typed before the roll starts, nothing is emptied; typed during
       it, the copies go at once and what was typed stays (tested). Either way the
       button is "Send message" again and the note rolls back to "* Required".
    The button keeps saying "Delivered" and cannot be pressed (so nothing goes out
    twice) until the visitor changes something. There is no timer on it.
  - `failed`: the error colour (outline), a cross drawn in and "Couldn't send"; the
    notice with the email fallback shows at the same time. After `SEND.failedHold`
    (2.8s) it goes back to idle, reading "Try again". It cannot be pressed during the
    hold.
  The result comes from `useActionState` (`pending`, then `state.status`); for a
  failure, `shown` remembers which result's hold is over, so a result that came with
  the page (a send without JavaScript) skips the hold. Words changing in place fade in (`key`). Layers
  that are off are `aria-hidden`. A visually hidden `role="status"` announces
  "Sending…" and "Message delivered. Thanks, name. I'll respond soon." (the thank-you
  half is now also on screen, in the note; "Message delivered." stays screen-reader
  only, since the button says "Delivered"; "Message sent" over "on its way to me" said
  two things); the failure is announced by its notice
  (`role="alert"`). With reduced motion nothing is animated and the spinner pulses
  instead of turning. The success path was first checked by faking a sent result on
  the server for two runs (not left in the code); it has since been run for real
  against a local stand-in for Resend (see the next point).
- **What a send does on the server** (`app/contact/actions.ts`, `lib/sendContact.ts`,
  `lib/contact.ts`; setup in `.env.example`, values in the git-ignored `.env.local`
  and, online, in Vercel's environment variables). Two emails, both plain text,
  through the Resend REST API, from `CONTACT_FROM` (`Marmik Soni <hello@marmiksoni.co>`,
  a real mailbox on a verified domain; defaults to `site.name <site.email>`):
  1. **To the owner** (`CONTACT_TO`, default `site.email`): the visitor's answers,
     with Reply going to the visitor. The visitor sees "Delivered" only if Resend
     accepted this one. With no `RESEND_API_KEY` the form says it can't send yet and
     offers the `mailto:` fallback, as before.
  2. **To the visitor**, only after 1 succeeded (owner's request, 2026-12-04: "send an
     email to the prospect that my message is sent too"): "Got your message", Reply
     going to the owner. It runs in `after()` (`next/server`; on Vercel it uses
     `waitUntil`), so the visitor never waits for it, and if it fails nothing changes
     for them: their message has already arrived. Its words are `emails.confirmation`
     in `contactCopy.ts`, fixed, and **never repeat what the visitor wrote**; the
     greeting is their first name, or "there" if that looks like a link, address,
     markup or contains a digit (`firstNameOf`), and it is sent only to a plain
     single address (`isPlainAddress`, stricter than the form's own check).
  Staging (`staging.marmiksoni.co`, Vercel Preview) and production (`marmiksoni.co`)
  read the same variable names, so the key is added to each environment. Checked with
  a local stand-in for Resend (the URL swapped for a run, restored after): two
  requests in order, with the right `to`, `reply_to` and subject; a link-like name
  became "Hi there"; an address with an apostrophe and a plus was accepted.
  **Not done yet, on purpose (the owner: "we do proper spam protection later")**: any
  rate limiting, a CAPTCHA or Turnstile. Until then a script can make the form email
  its fixed note to any address, so add it before the site is announced.
- **The message box starts a small paragraph tall: three lines** (`min-height:
  1.6em * 3`: 90px on a phone, 110px at 1440px), and grows with what is typed up to
  fourteen lines (`field-sizing: content`; where a browser lacks it, it starts five
  lines tall with a drag handle). The owner asked for this on 2026-12-06: the Send
  button sat right under the placeholder, and the last answer needed "a small
  paragraph type of space" even when empty. It was eight lines in the reference, six,
  two, then one line (so its error, "Add a line or two about your idea.", sat as
  close to the placeholder as every other row's); the owner's request overrides that.
  The cost: the error comes after the box, so it now sits at the box's bottom, two
  lines under the placeholder (measured at 430px: the box is 89.6px, the error 74px
  below its top). The empty height the roll after a delivery eases to is measured
  (`rollAnswers.ts`), so it follows this by itself. On a 320px phone the placeholder
  wraps to two lines and only one blank line is left under it.
- **A missing answer is slid to, never jumped to** (`glideTo` in
  `SmoothScrollProvider`, values in `GLIDE`, `lib/motion.ts`): on a send with a
  missing or invalid answer, the page glides to that answer's row, the row landing
  38% of the free height down the screen. The motion is **quart in and out**
  (`8t^4` then `1 - (2 - 2t)^4 / 2`, about the curve big portfolio sites use for
  page moves), over `0.9s + distance / 1700px`, at most 1.9s (1.3s for 650px). The
  first two versions used sine in and out, which the owner called "boring": it was
  too even. Quart sets off slowly, rushes through the middle at about four times the
  average speed and takes a long soft landing (measured at 390px, 694px to 42px,
  every 140ms: 694, 691, 664, 581, 390, 169, 78, 48, 43, 42). Focus goes into the
  field only once the glide has arrived (browsers jump to a focused field, and a
  phone's keyboard would open mid-slide), with a timer so it is never lost if the
  visitor scrolls away. A row already well inside the screen does not move the page
  at all. With reduced motion it is brought into view at once.
  **No jump before the slide** (the owner's screen recording, 2026-12-06: on the
  first Send with an empty form, scrolled to the bottom, everything dropped for a
  frame, then the slow slide began; later sends did not, because the errors were
  already there). Cause: the error lines go in above the screen (about 66px at 1536px
  wide, 98px of page height in all), Chrome's scroll anchoring moves the page by the
  same amount to hold what is on screen (1059.2 to 1124.8), but Lenis does not hear of
  a scroll it did not make until the browser's scroll event, a frame later; the slide
  started from Lenis's old position, and its first frame pulled the page back by those
  66px (measured: the last row 198.4 to 264.1px in one frame with `scrollY` unchanged).
  Now `handleSubmit` puts the errors in with `flushSync` inside `holdPosition`
  (`SmoothScrollProvider`), which measures the first visible row before and after and,
  where the browser did not anchor (Safari has no scroll anchoring), scrolls by the
  difference with `jumpTo`; and `glideTo` calls `activeLenis.resize()` first, so Lenis
  starts from where the page really is. Measured, the same flow: the last row moves
  0.1px at the click (with anchoring switched off as well), then the slide runs as
  before. Do not start a Lenis slide in the same task as a layout change without
  that `resize()`.
- **Where we differ from the reference on purpose**: the Send button is the
  site's outlined pill that morphs, not a coloured circle, with no line;
  the details labels never go below 10px (the reference's are smaller); "* Required"
  stays as a legend; the placeholder ends in an ellipsis on a phone instead of being
  cut.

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
- **Scrolling with the wheel or the trackpad is a spring** (`lib/wheelSpring.ts`,
  `SCROLL` in `lib/motion.ts`, `SmoothScrollProvider`). The owner felt the page
  "jitter" when scrolling up and down, most when the page had not finished moving and
  they scrolled the other way (2026-12-06). It was Lenis's own tween: each wheel tick
  restarted a 1.2s exponential-out curve from the current position, and that curve
  starts at about seven times its average speed, so every tick made the speed jump at
  once (measured in the browser with scripted wheel events: up to 700 to 1000px/s in a
  single frame), and a tick against the direction of travel flipped it. Frame pacing
  was never the problem (median 6.9ms, worst 12.9ms over a full page of scrolling at
  144Hz). Now the page follows a **critically damped spring** (`SCROLL.spring`, 10
  rad/s) pulled towards the wheel's target; it keeps its speed from one tick to the
  next, so a tick changes how the page accelerates and not how fast it already goes,
  and a reversal turns round in one smooth curve. It settles like the old curve (within
  1% in about 0.66s) but sets off softer, which is the weightless feel the rest of the
  site has. Measured the same way on the real Lenis: the largest one-frame speed change
  fell from 715 to 311px/s (3 notches down, 1 up), 590 to 243 (alternating every
  150ms) and 981 to 604 (a long run down and back); a clean simulation of the same
  inputs gives 600 down to 110px/s, with no step frames at all. Every run ends exactly
  where the wheel asked.
  - **How**: Lenis keeps all the input work (nested scroll areas, locking, units, the
    page's limits); `springWheel` replaces how its `Animate` object moves, only for an
    animation started without a `duration` (the wheel's). A slide with a duration
    (`glideTo`, the in-page links) is untouched and runs as before: the links pass
    `SCROLL.anchor` (1.2s, the old curve) explicitly now, since Lenis no longer has a
    default one. A wheel tick in the middle of a glide carries on from the glide's
    speed. `Animate` is private to Lenis, so `springWheel` checks it is there and does
    nothing if a later version changes it (the page then scrolls with Lenis's own
    smoothing). Reduced motion keeps Lenis's instant scroll (`lerp` 1 is not sprung).
  - **Tuning**: `SCROLL.spring` is the only number. Higher is snappier (13 sets off as
    fast as the old curve but has a few step frames again), lower is floatier (9 is the
    smoothest and a little slow). Do not give Lenis a `duration` or `easing` again: the
    wheel would go back to restarting a tween.
  - **To measure**: expose the instance for a moment (`window.__lenis = lenis` in the
    provider, removed after), dispatch `WheelEvent`s on `main` on a schedule, log
    `scrollY` every `requestAnimationFrame` and take the largest change of speed
    between frames. The tab must be in front, or rAF runs at about 1fps.

## Breakpoints (layout only; sizes come from `--p`)

| Width | Layout |
|---|---|
| 1024px and up | Process: label, title and description in one row |
| 900px and up | Hero lede beside the headline, level with its last baseline, in two or three lines |
| 899px and below | Hero lede drops under the headline, right-aligned |
| 769 to 1023px | Process: the description drops under the title |
| 768px and below | Everything stacks, photo first. Process: label, title and description one under the other. Navbar links are replaced by a "Menu" button (the phone menu, above). |

Why the hero breaks at 900px (it was 1023px): the headline is 100px from about
670px up to 1024px and takes 566px of the width, while the room beside it shrinks
with the screen. The owner shot a window about 946px wide (a laptop at 125% display
scaling), where the lede had dropped under the headline in two lines, and asked for
it to stay level with the headline and be allowed more lines. The hero is now a
two-column grid: the headline's widest line, then the rest for the lede, with a
column gap of 0.4 of the headline's size (at least `--gap`). The lede has no forced
line break: it wraps (balanced) to the column's width and is never wider than 15em
(two comfortable lines), so the two-line look of wide screens is unchanged and a
narrower one gets three lines (946px: 3 lines, 95px clear; 900px: 3 lines, 52px
clear; 1024px: 2 lines, 89px clear). Below about 900px even four short lines do not
fit beside it, so it goes under. If the headline or lede copy changes length,
re-measure those gaps.

The `/contact` page keeps its own breakpoint, 768px (see "`/contact`"), because its
columns (form and details) are fitted to the reference's proportions and the
details column would be too narrow for the email address below it.

## Checked

Sections, checked at 1280x720, 1003x728 and 375x812: no lines or labels remain;
the gaps between hero, About, Process and Work are equal at each size; the About
text's capitals meet the portrait's top edge; the contact frame equals the screen
height; nothing scrolls sideways at 375px.

Work, re-checked at 1280x720, 1003x728 and 375x812: projects scroll normally,
and each fits within one screen at laptop sizes (title row plus photo).

The /about page (the 2026-12-04 rebuild), checked at 375x812, 768x1024, 900x1000,
1440x900 and 1920x1000, light and dark: at 1440 the title's baseline to the
hairline is 138.7px (the reference: 138.8px), the portrait is 792 x 1069px at
x=538 (786 x 1061 at 538.5), the text's first capitals are within 1px of the
portrait's top edge, and the portrait's bottom meets the band's top. At 1920 the
title's last baseline is at 485.4px (the same as the work page's), the portrait is
1035 x 1397px at x=721 (1037 x 1400 at 720.6) and the circle's left edge is
1287px (1292.5). The text and portrait stack at 768 and the columns at 375;
nothing scrolls sideways at any of the five. No inline transform is left on the
circle or the portrait after the reveals, and the text above the fold has been
put back together (SplitText reverted).

The /work page, checked at 1064x800, 1440x900, 1920x1080, 768x1000 and 375x812, light
and dark: header row and rows land within a few pixels of the reference's
measurements at each width (the text edge and the hairlines within 13px, the rest
within 5px); "Show more" adds the last three rows and moves focus to the first; the
list-to-cards switch ends with no inline width, height or transform left on a
picture. After the filters were taken out and the title became two lines: the title
is 70.65px at 1440, 33.8px at 375 and 28.3px at 320 (two lines at all three,
inside the page padding), and no page scrolls sideways at 320, 375, 600, 800 or
1440. The layout buttons show at every size: stacked under the title at 320 and 375
(53 to 54px tall), on the title's row from 600 (their left edge 137px clear of the
title's first line at 600); the compact list is 77px a row at 375 and 92px at 800,
with its years flush with the buttons (800: both end at 780px), and at 320 a long
role or name wraps instead of overlapping the year. The cards open first below
1024px and the list from 1024px; the switch works both ways at 320, 375, 800 and
1440. The
layout buttons' bottom is within 1px of the title's last baseline and their right
edge equals the years' and the "YEAR" label's right edge (1064: 928.9px, 1440:
1222.9px, 1920: 1600.1px); the button under the pointer is the one hit, and a
click switches the layout. The "All work" pills (home and case study) lean 25 to 30px toward
the pointer and return to `none` when it leaves.

Measured in the browser at 1908x967, 1536x864, 1440x900, 1280x720, 1100x800,
1024x768, 800x1000, 768x1024, 375x812, 320x700 and 812x375.

Hero only, re-measured for the lede change at 2560x1250, 1920x950, 1536x730,
1366x650, 1280x600, 1024x768, 1023x768, 1003x728, 1000x520, 932x430, 900x650,
820x700, 770x900, 375x812 and 320x700: the hero is exactly one screen at every
size, the headline and lede never overlap, and stacked, the lede ends 20 to 24px
above the screen edge. Every alignment
above is within 1px, the hero and the contact frame equal the screen height, and
nothing scrolls sideways at 320px.

Hero lede beside the headline, re-measured on 2026-12-05 for the flexible lede at
2560x1250, 1920x950, 1182x916, 1024x768, 946x733, 900x650, 820x700, 390x844 and
320x700: the hero equals the screen height at each, the lede's last baseline is
within 1px of the headline's where it is beside it, it is two lines at 1024px and up
and three at 946px and 900px, two lines stacked at 820px and 390px and three at
320px, and nothing scrolls sideways.
