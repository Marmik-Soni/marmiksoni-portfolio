# Page frames and alignment

The home page is a sequence of frames. Each one has a rule that holds at every
screen size, so nothing lines up "by luck" at one width and drifts at another.

## The frames

| # | Frame | Rule |
|---|---|---|
| 1 | **Hero** | Exactly one screen: the navbar row plus the hero. The headline sits at the bottom, and the end of its last line, descender included, is one `--edge` above the screen edge. Beside the headline (900px and up) the lede's last baseline is on the headline's last baseline; it takes the room the headline leaves, keeps a clear space of 0.4 of the headline's size, and wraps (balanced) into as many lines as that needs: two on a wide screen, three just under 1000px. Under it (899px and below) the lede stands on the headline's left edge (right-aligned until 2026-12-29), and the portrait fills the rest of the screen under it (see "The portrait in the hero"). The two never overlap. |
| 2 | **About** | The About intro in large type (see "About and the set paragraph") beside the portrait (5:4, which makes it as tall as the services' photo), on one screen (1024px and up). The portrait's left edge and the services' names are on one line, half a column into columns 7 to 12 (`--shared-edge`; owner, 2026-12-31). Below that the portrait, 16:9, is over the paragraph; on phones it is in the hero. |
| 3 | **Process** | The services: five photos that scroll past five big names and a text, which stay and change with them. See "The services" below. |
| 4 | **Contact** | Exactly one screen, so at the end of the page nothing from the section above shows. The bottom row's lowest ink (the values' descenders) is one `--edge` above the screen edge, the same margin as the hero. |

Between frames the page flows normally.

### Sections (how the frames are separated)

Sections are told apart by space alone. There are no lines, number labels, boxes
or colour changes between them (tried and removed: thin lines with "01/ About"
labels looked heavy).

- `--section-gap` (globals.css): the space above each section. It runs from about
  100px on phones to about 175px at 1280px wide (13.6% of the width) and 288px at
  2560px, so the gap stays generous at every size.
- `--block-gap`: the smaller space between parts inside one section.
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
  with the theme. In the dark theme the About band (`--band`) is
  `#262626`, a step lighter again, because the two touch.
- **How it is built** (`globals.css`, "Footer curtain"): `footer[data-curtain]` is
  `position: sticky; bottom: 0; z-index: 0`, and the `main` before it
  (`main:has(+ [data-curtain])`) is `position: relative; z-index: 1` with the canvas as its
  background, so the page covers the footer and the footer is uncovered from the bottom
  as the page's end passes. **Not `fixed`**: `.page` has `will-change: transform`
  (AGENTS.md §7), which makes it the containing block of fixed boxes and the footer
  would scroll away with the page. `main` is also as wide as the screen (`margin-inline:
  -px; padding-inline: px`, the same content box as before), or the footer would show in
  the 20px gutters. **The navbar is part of that covering layer too** (`.top` in
  `Navbar.module.css`: a wrapper with the canvas as its background, as
  wide as the screen; `z-index: 2` since 2026-12-29, one above `main`, which otherwise cut
  the links' focus rings at the bar's bottom edge). The pinned footer fills the whole screen, the bar's strip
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
  scrolls like any block) when its words push it past its own `min-height`: a phone on its side
  (700 x 360: footer 405px), or a page zoomed in far. Checked at 915x786 (footer 786),
  375x812 (812) and 700x360 (off).
- **A phone's bars** (2026-12-29). Chrome hides its bars on the way down and shows them on
  the way up, so the footer is `100lvh` tall, the screen without bars. At `100svh` it was
  too short once they hid: a pale strip of the page stayed above it and the shade never
  cleared. With the bars shown, only empty grey is off the top: the words are centred in
  the tall screen but kept out of its top `--bars` (`tokens.css`, `100lvh - 100svh`). Not
  `100dvh`: that changes the page's height every time the bars move. The scrub ends at the
  page's edge reaching the top of the screen, not at a height measured earlier. Tests:
  `tests/browser/phone.spec.ts`.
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

### The footer's sizes

Calm on purpose (the owner, 2026-12-29: "too large on text"): the headline is `28px + 42px *
--p` (49px at 1440px, 59px at 1920px; it was `36px + 92px * --p`), the button `17px + 4px *
--p`, the space between them `28px + 24px * --p`. The frame is still one screen: the rest is
empty grey.

### The footer's bottom row

Redone on 2026-12-04 after a reference footer the owner shared (two screenshots, a
wide one and a phone one; the format only, the words are ours). Small grey capitals
over a value, in groups (`Footer.module.css`, `.bottom`):

- **Desktop (769px and up)**: one row on the bottom margin. At the left, Copyright
  (`© 2026 Marmik Soni`) and Local time (`LocalTime`, the contact page's clock),
  `32px + 34px * --p` apart; at the right, Socials (LinkedIn, Bluesky, from
  `site.socials`), `20px + 21px * --p` between links. The three groups share one
  top and one bottom (measured: label tops equal and value bottoms equal at 1440,
  1920, 769px). Labels are `max(12px, 9.6px + 4.2px * --p)`, uppercase, 0.05em,
  `--soft`; values are `15px + 2px * --p`, a step
  under the navbar's (the owner, 2026-12-29, found the footer's text too large), weight 500, `--ink`;
  a link goes `--soft` on hover (it used to be the other way round: the whole row
  was grey). The links keep their soft magnetic lean. The gap from label to value is
  `10px + 14px * --p`.
- **Phone, both ways** (up to 599px, or up to 480px tall; the owner, 2026-12-31): no socials, the
  message in the middle of the screen, copyright and local time at the bottom, on every page with
  the full footer. The contact page keeps its own (below): there the links are its details.
- **Small tablet (600 to 768px)**: the socials come first, full width,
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

### The portrait in the hero (owner, 2026-12-29)

- The big "I help brands stand out ..." paragraph moved below the portrait, where it leads
  into the Process steps. The Process intro it replaced ("I prioritise close
  collaboration ...") is still in `process.ts` (`processIntro`), not shown: two big
  paragraphs one after the other read as repetition.
- Where the headline and lede are stacked (899px and below, not a phone on its side), the
  hero looked empty, so the portrait fills the rest of the first screen and ends one
  `--edge` above its bottom. The About section hides its own copy with the same media
  condition; a hidden lazy image is not downloaded. The text is therefore no longer
  centred on phones; older notes below about centring describe the version before this.

### One left edge and one type scale on phones

The owner's recording of the phone home page (2026-12-29, "unpolished") showed three left
edges and seven sizes of text. Everything now starts at the page margin, and there are five
sizes under the headline: 33px project titles, 26px for the large paragraph and the step
titles, 20px for the lede, 18px for the About text, 16px for descriptions (labels are 15px).
Sections are about 120px apart, more than any space inside one. Each is a second `--p` line in
a `min()` or `max()` that meets the desktop's curve between 600 and 1000px, so desktop sizes are as
they were.

### About and the set paragraph

The About copy is the owner's own words (`src/content/about.ts`, as of 2026-12-03),
in three parts:

1. **Intro** (shown above the Process steps since 2026-12-29): "I help brands stand out in the digital era. My work sits where
   creativity meets ..." in the set-paragraph style. The style lives in one place,
   `components/SetParagraph`: from tablet width up the first line is indented (at 768px and
   below there is no indent). Below 1024px it is left-aligned (owner, 2026-12-29; justified
   before, which left wide holes between the words, worst on phones), leading is tight (1.12)
   and the size is `calc(26px + 34px * var(--p))`. From 1024px up it stands in six columns
   beside the portrait (owner, 2026-12-30: "move the text right next to the portrait image,
   just keep the paragraph effect"), on the left, because the person in the photo looks that
   way. There it is justified and sized from its own width: `100cqi / --set-ems` (14.72 on laptops, 15.15 under 1024px so that Safari has room too) with an indent of
   7%, so it breaks into the same seven lines at every width. One line ("creativity meets
   user-friendly") has gaps of 0.6em, the others about a normal space; every other size left
   more holes. Those two numbers belong to this text and this column: if either changes, try
   others and keep the pair with the smallest widest gap. Words are never cut (owner, 2026-12-06): no hyphenation, and a word
   with a hyphen inside ("user-friendly") is held on one line (see "Justified or
   indented paragraphs" in `docs/TEXT_REVEAL.md`, which also says why hyphenation would
   need the reveal changed first).
   **On a phone held upright** it is exactly as big as the services' names under it (`100cqi / 11`,
   the same letter spacing; the owner, 2027-01-01: "RN it looks too small"). A line holds only
   three or four words then, and justified they stood several letters apart ("user-friendly" has
   a line to itself), so there it is indented (14%) and left-aligned. Change one size and change
   the other.
   `text-wrap: pretty` keeps a lone word off the last line (`balance` changes nothing:
   the paragraphs are over its line limit).
2. **Lead** ("I'm passionate about web technologies ...") and 3. **Aside** ("Away from the
   screen ..."): on the About page only. On the home page they stood beside the portrait until
   2026-12-29, when the owner called the lead "super redundant" next to the paragraph below it.
   The aside went with it: one grey line alone beside a photo looked left over.

Phrases can be set in the lighter grey by passing parts instead of a string to
`SetParagraph` (the About intro does, for everything but "stand out", "creativity meets user-friendly
interfaces" and "every angle"; owner, 2026-12-29).

### The services (`components/Process`)

Five photos that pass as the page scrolls, and words that follow them (the owner's idea and
recording, 2027-01-01: "before they had to stop scrolling to hover to see all of them, now they
keep scrolling and they get to see them without interruption"). It replaced one photo that changed
as the mouse went over the names. Also tried and dropped: a version that held the whole screen (it
interrupted the flow of the page: here the photos never stop), and rows that opened on hover.

- **1024px and up**: the photos in columns 1 to 6, one under the other with one `--gap` between
  them, each as wide as the About paragraph above and as tall as the portrait (26:19, at most 80% of
  the screen's height). The names and one text are in 7 to 12, on the portrait's left edge
  (`--shared-edge`). They start beside the first photo, stay (`sticky`) once it is in the middle of
  the screen, and leave with the last one. `.side` is as tall as one photo, which is what makes both
  ends right: change one height and change the other.
- **The photo nearest to the middle of the screen** is the one the words are about: its name in full
  colour with a dot, the others at 48% (3 to 1 on the page, large text), and its text.
- **No hover.** A click on a name (or Enter) slides the page to its photo, and the words go straight
  to it: the ones between are skipped. The visitor's own scroll takes over at any moment.
  The reel holds only what has been chosen, each text beside the one before it, so first to last is
  one turn; with all five on it in order, the texts between went by (the owner, 2027-01-01).
- **A photo on its way in is a little blurred** and is sharp by the time the words are about it (the
  owner asked, 2027-01-01: "a little blur on coming photos except the last one"). It follows the
  scroll (`--soft-focus`, `Services.tsx`), so a stop leaves nothing half done. The first photo has the
  words from the start, so it is never blurred; nor is the last, nor one that has passed. 1024px and
  up only.
- **The text** (`switchText.ts`, `SERVICES.reel`): one reel, line by line behind masks. **There is no animation per change**: the service on the screen pulls
  the reel to its text, and the next one only moves the pull, so the reel turns from wherever it is.
  Down the page it rolls up, back up the page it rolls down. The owner approved it in a sketch ("This
  is perfect", 2026-12-31), with the text readable 0.3s after the last change. It is not tied to the
  scroll itself: a stop would leave it half turned. Before it, every change had a roll of its own
  that had to finish, and the text fell behind ("easy way out": cutting it short, waiting, quicker
  rolls; "boring and plain": the plain reveal).
- **A phone held upright**: nothing stays. Each service is its name, its photo, its text, one under
  the other, and much more space before the next name (the owner agreed to the order, 2027-01-01).
  Name first also keeps it apart from the projects after it, which start with the photo.
- **A tablet, and a phone on its side** (600px and up, or 480px high and less): each service is a row,
  the photo beside its name and text, in the page's two columns. On a phone on its side a photo is
  as tall as the screen with the browser's bar, less 48px.
- So the names and texts are in the page twice, and only one of the two is ever displayed.
- The pictures (`public/images/services`) are photos of hands (Lorin Both, Unsplash License:
  commercial use, no credit needed). They were taken as silhouettes; the skin is the photos' own,
  brought up from the shadows. **The same off-white wall in all five, light screens and natural
  hands, all equally bright**: with white screens beside black hands every change flashed ("I am being
  flashbanged"), and an all-dark set was "too dark on bright mode" (the owner, 2026-12-31). The
  devices differ on purpose: one scene for all five felt like an "easy way out". On the dark page
  they are dimmed a little. No generated images and no made-up clients. The owner turned down one
  with code on the screen. If the hero changes, the screens need taking again.
- The text is in `src/content/process.ts` and is **draft copy**. Tests:
  `tests/browser/services.spec.ts`.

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
themselves) on phones (4:3 on the cards since 2026-12-31, see "Cards" below). The gap between projects follows the `--p` curve, and the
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
  the picture, so a screen reader reads the heading before the image; the photo is drawn first at
  every width (on phones since 2026-12-29: it marks where the projects start after the steps). The column is as tall as the photo and `justify-content:
  space-between` puts the title, the description and the areas of expertise
  (`.header`) at the top and the buttons at the bottom; `gap: var(--stack)` is the least
  space between them. The title is trimmed, so its capitals sit about 10px under the
  photo's top edge and the chips' bottom edge 10px above its bottom one: level with the edges
  they looked off (the owner, 2026-12-29, who also asked for the description under the title
  and the expertise). The description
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
- The whole frame is also a link for the mouse (`/work/<slug>`): clicking the
  photo or the title opens the case study. That cover link repeats the "Case
  study" link, so it has `tabindex="-1"` and `aria-hidden`: that one is the one
  real link for keyboard and screen readers. The cover is not inside the revealed
  text, because the text is rewritten while it animates.
- Hover (mouse only): "See more" appears at the pointer anywhere on the project, the text
  column included, follows it, and fades out as the pointer leaves the project or the
  project scrolls away from under it, so there is never more than one (the owner,
  2026-12-29; leaving it where the mouse went out was a misreading). It hides near the
  buttons and never leaves the project's box. The photo pushes in slightly. The title does nothing on hover: the owner found the underline
  that used to draw under it "super ugly" and had it removed (2026-12-04), here and
  on the case study's next-project teaser, so `.project-underline` and `data-project`
  are gone; don't bring either back. A touch screen has no "See more" at all:
  people tap the picture or "Case study" anyway (the owner, 2026-12-29). With a mouse and
  reduced motion it rests in the photo's corner.
- Tried and rejected on the same day: the title over a photo at the right with the
  description at its left, first with the buttons at the top and then at the bottom
  (the owner: not balanced, twice). The two other sketches they saw and did not
  pick: all text in one block at the left with the photo at the right (B), and the
  photo first with the title and description underneath (C).
- **The last line** (the owner, 2026-12-31, from an approved sketch; it replaced the "Case study"
  pill, the pastel tags and "Live site", which is in the case study): what was done, in grey, from
  the `expertise` list ("Design & development"), and at the right "Case study" with the
  up-right arrow, weight 500, no fill, no underline (`CaseStudyLink`). On laptops it sits at the
  photo's bottom edge. Its arrow leaves in 0.16s and a new one follows from the opposite corner in
  0.36s with a hair of overshoot, **not** on the times of "Live site": without that button's fill
  they were "too slow lifeless". It leans gently to the mouse, and a tap plays it (`settle`). The
  pastel panels say no role or year here (`bare`): the line does.
- **Cards: phones (768px and below) and upright tablets (up to 1023px)**. Read straight down: the
  picture (4:3), then, 10px in from its edges, the title, the description in grey and the last
  line. Below 700px one card under another, with a hairline halfway in the wide space between two
  projects (inside Work only; sections still have none). From 700px up two cards side by side,
  `--columns` apart, their last lines level, no line. A tablet on its side keeps the laptop's layout.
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
  to push on a flat panel. The case study's bands (`scenes`) show
  screens of the made-up websites instead.

The case study page (`/work/[slug]`), after two references the owner picked (2026-12-29;
the approach only: type, colours, words and pictures are ours): Fluid Glass's project pages
for how the text is laid out, Dennis Snellenberg's case studies for how the website itself
is shown.

1. A big title (`--work-title`), then the facts in three columns: Role, Built
   with, Year. A soft label above each value, no lines. The facts and the text
   stand on the title's own edge (`--e`; `--inset` in case.module.css), with the same room
   at the right (the owner, 2026-12-29: title, facts and picture had three unrelated edges).
   **The "Live site" button (`LiveButton`) is at the right end of that row**, in
   the third column: its right edge is the text columns' right edge (so
   the space at its right equals the first fact's at its left: 217px each side at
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
2. One wide picture (5:3; 4:3 on phones), an even step wider than the text on both sides
   (`--c`, 110px from the screen's edges at 1440px, as on the reference), with nothing on
   its edge.
3. The overview: the project's `tagline`, large, starting at the facts' second column, with
   a soft "Overview" at the title's edge.
4. The chapters (`chapters` in projects.ts). Each is a soft label, a short title in the first
   column and the text in the other two (at most 36em wide), on the facts' own three
   columns; the title's and the text's first lines share one top. No lines between them
   (Fluid Glass has them): one space, `--chapter-gap`, sits above and below every text. On
   phones a chapter reads down: label, title, text.
   Under its text a chapter can show the website (`scenes`), on full-width bands of the
   project's own `tone` (left out, a soft tint of the page that follows light and dark
   mode). `show` picks how: `laptop` (a drawn laptop, 76% of the page's width), `screen` (a
   plain desktop screenshot, 68%), `full` (edge to edge, 16:10) or `phones` (three phone
   screenshots side by side at every width). On phones the first two take the page's width.
   Bands in one chapter touch and read as one backdrop. The laptop is two CSS shapes sized
   in container units, not a picture, so there is no device image to keep.
5. The next project (`NextProject`), which ends the page, right down to the footer's curtain
   (no `--section-gap` under it). Short (under half a screen) and centred, so it reads as an
   ending: "Next project", the name, a plain "See all work", and a small glimpse of the next
   picture coming up from behind the page's end. The whole section is one link and "See all
   work" sits above it; a mouse on it draws a line under the name and brings the picture up a
   little. Tried before: a small centred teaser with a whole picture (the owner wanted
   better) and the top of the next page as it is (commit 59a0984; "weird", because it looked
   like a new page starting halfway down this one).

The project data is placeholder text until the real projects go in: each placeholder says what
to write there. The screens of the first two are made-up websites
(`public/images/placeholders`); delete that folder once real screenshots replace them.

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
  26px (320px wide) and 34px (from about 400px) so About's "I help brands stand
  out", the longest line, is one line on a phone. Weight is `--wght`, `letter-spacing: -0.035em`.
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
  132.5`; at 768 `204.1 / 275.5 / 77.7`; at 375 `180.3 / 241.1 / 18.3` (before
  2026-12-29, when phones got a slightly smaller title so About's is two lines too). The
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
  --p`). Under that curve the size is held on phones (see "Titles"), so each title
  is two lines at every width.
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
- **Achievements band**: a full-width band (`--band`: `#e8e8e6`, `#262626` on the
  dark theme) that runs right up to the footer, with no strip of the page's colour between
  them (`--page-end`; the owner, 2026-12-29), with the heading "Achievements" at `--c` and three columns. Each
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
  magnetism"; about 15px at the end of the email address). The links are `inline-block` with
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
  is the shared pill (`pill.pill`: grey with a dot, a fill that grows from the dot
  on hover and focus, see "The shared pill" below; `useMagnetic(MAGNET.strong)`) on the
  form's right edge. **The note ("* Required",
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
  **What is inside changes** (`data-phase` on the button, from `ContactForm.tsx`; `SendButton.tsx` and its CSS
  in `SendButton.module.css`, one ease `cubic-bezier(.65, 0, .35, 1)`, 0.5s). Each
  state is a `SendLayer`: laid over the same place, centred, crossfaded (the one
  coming in waits 0.14s so they overlap). The width and height come from a hidden copy
  of "Send message" (`.ghost`, the only thing in the flow), so no state can change
  them (measured at 1006px: 198 x 55px in all four states, in the real flow too; at
  390px 186px).
  - `idle`: "Send message", or "Try again" after a failed try. The grey pill.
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
  - `failed`: the error colour (the pill's grey in the error colour: 12% fill, no
    outline), a cross drawn in and "Couldn't send"; the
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
- **What a send does on the server** (`lib/deliverContact.ts`, `lib/sendContact.ts`,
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
  site's grey pill that morphs, not a coloured circle, with no line;
  the details labels never go below 12px (10px until 2026-12-29, too small to read) (the reference's are smaller); "* Required"
  stays as a legend; the placeholder ends in an ellipsis on a phone instead of being
  cut.

## The shared pill (`PillButton/pill.module.css`)

Its hover was studied from a screen recording of a reference site (format only, owner,
2026-12-06: "a really nice and subtle button hover ... when the user clicks on it, it
transforms back to its original state as the page transitions"). Frame by frame
(about 25fps): at rest the pill is a shape with a small dot before the word. On hover
the dot grows into a circle that sweeps out to fill the pill (the leading edge is a
visible arc for a few frames), the word turns to the other colour and slides one slot to
the left, and an arrow slides in on the right; leaving plays it backwards. The pill's
width never changes.

**Every button is a filled grey pill, with no outline** (owner, 2026-12-06: "I like the
case study button with the full grey background more than the bordered one with white. Let's
make all buttons like that"). The grey is the ink colour at 9% (`color-mix`), which reads
as grey on the light page, on the dark one and on the footer's slab, the same grey the old
"Case study" chip had. That is `.pill` (footer "Let's talk", "All work", "Show more",
"Back home", Send), `.small` ("Case study"), `.plain` (the two layout buttons; the one in
use is ink-filled) and the "Live site" chip. The 1px border is still there, transparent, so
every pill keeps the exact size it was fitted at (the footer's is still 158 x 58px, Send
192.4 x 54px); the hover no longer touches any border colour. Send's `failed` state is the
same grey in the error colour (12%), and `sending` and `sent` are ink-filled as before.

**Speed and ease** (owner, 2026-12-06, after the first version: "the hover is in the
correct order but it's too quick ... a little smoother and slower, not too slow, a smoother
ease in and out"). The first version took the recording's 0.2 to 0.25s fill on a hard
ease-out, `cubic-bezier(0.16, 1, 0.3, 1)`, which is 90% done in the first 0.15s: it read as
a snap. The second try was 0.65s on `cubic-bezier(0.65, 0, 0.35, 1)` (an ease in and out,
the contact form's curve), and the owner found that "a little bit too slow: slightly
quicker won't hurt, but not as fast as before". **Now it is 0.5s on the same curve**
(which is the number to move if it needs another nudge: `--sweep`, and the pressed one
below with it): the dot grows slowly, the fill's edge crosses the pill in the middle of
the sweep (about 30 to 70% of it, three frames of it measured at 25, 40 and 55% of the
sweep), and it lands softly with the arrow last. The word changes colour as the edge
passes under it (a share of the sweep, `--word-delay` / `--word-time`: 30 to 58% going in,
42 to 68% coming out), and the arrow shows a little after the fill starts (`--arrow-delay`)
and goes at once on the way out, so it is never left in the wrong colour on the open side.
Those four are custom properties set again when hovered, because a transition takes its
timing from the state it is going to. The fill's circle ends at 125% (of the box's
diagonal over root 2): enough to cover the far end of the longest pill (Send, 192 x 54px,
needs 108%), with no dead time at the end of a slow ease.

How it is built (all in `pill.module.css`, no JavaScript for the hover):

- `.pill::before` is the ink layer, the pill's size (`inset: -1px`, `z-index: -1`,
  `isolation: isolate` on `.pill` so it stays behind the text), cut with
  `clip-path: circle(var(--dot) / 2 at var(--dot-x) 50%)` at rest (the dot) and
  `circle(125% at var(--dot-x) 50%)` on hover. Animating the clip is the sweep.
- **What shows is in the middle of the pill**, the dot and the word at rest, the word and the
  arrow hovered (the owner, 2027-01-01; the arrow side had 5px more, the dot side 9px less).
  Hence two numbers, each half of what the mark adds to the word: `--dot-half` and
  `--arrow-half`. Change the dot, the arrow or a space and work them out again.
- The word's slide is the padding: `--pl` and `--pr` (`--pad-x` plus and minus one of those, so
  their sum is constant and the width holds) and `padding-left/right` transition. No
  transform on the text.
- `.pill::after` is the arrow, drawn as an SVG `mask` over `background: currentColor`,
  so it follows the text colour; it fades and slides in from the left.
- Sizes: `--pad-y`, `--pad-x` (set where the pill is used: the footer's
  `.cta .button` sets its own), `--dot` 0.46em, `--sweep` 0.5s with
  `--sweep-ease` `cubic-bezier(0.65, 0, 0.35, 1)`. The colours are the page's `--canvas`
  and `--ink`; the footer defines its own pair (`#1c1c1c`, `#f4f4f3`) so the pill inverts
  correctly on the slab.
- `.plain` is the old simple pill (padding, border, fills on hover) for the two round
  layout buttons on `/work`; "Show more" is a real `.pill`.

**Nothing waits for a pressed pill** (2026-12-29 review). A View Transition photographs the old
page as a still picture, and a pill caught in the middle of its sweep would be frozen in it as a
blob. It used to be let go of first, and the page waited 380ms for it to play back. Now
`TransitionLink`'s `settle` prop (the pills pass it) puts the pill at the end of its sweep, with
no transition, the instant before the photograph (`finishTap`, `lib/tap.ts`): the picture holds
the finished, filled pill, with a mouse as with a finger.

**On a touch screen a tap plays the way in, one way** (owner, 2026-12-06: "on the phone there
is no such thing as hover, so clicking the button had no effect: make it one way for a tap, in
any touch based environment; only hovering with a mouse triggers the two way transition").
A finger never hovers (the hover rules are inside `@media (hover: hover)`, so they do not
apply on a phone), and a hover that plays in and back out has nothing to hold on to. So a tap
is its own trigger (`lib/tap.ts`): a finger that rests 0.05s on a `data-tap` button sets
`data-tapped`, **as it lands and not as it lifts** (`tapIn`, from the button's `onClick`, does it
for a tap quicker than that). A scroll that begins on the button lets it go again, and a second
tap plays it from the start. It only counts when it came from a finger or a pen (it remembers the last
`pointerdown`'s `pointerType`; a mouse or the keyboard, `detail === 0`, is not a tap and keeps
the hover and focus rules). The CSS treats `data-tapped` as the hovered state, in the same
rule as the keyboard's `:focus-visible`: for the pill (`pill.module.css`), for "Live site"
(`chip.module.css`: its arrow, its fill from the arrow, the word's colour), and a little
quicker, and with no slow start (see below). Nothing plays it back. What takes the
visitor off the button is what comes next:
- A pill that opens a page (`TransitionLink` with `settle`): **the page transition does not wait
  for the sweep to finish** (owner, 2026-12-06, first "the page transition on touch happens only
  when the animation finishes", then "we are still only transitioning after the animation
  completes: make it a chained action"). The sweep is a quick ease out with no slow start
  (`.pill[data-tapped]`: 0.3s on `cubic-bezier(0.2, 0.85, 0.3, 1)`, the fill over the whole pill
  and the word and arrow done in about a third of it), and the transition starts as soon as the
  next page is loaded **and the tap has been seen**: 0.15s of the sweep, which cover the pill, most
  of them while the finger is still down. (Before 2026-12-31 the sweep began with the click; the
  next page is often there 0.06s later, so the pill jumped to its end, a still picture followed,
  and the owner saw "the button animation doesn't work at all" and a page that waited.)
  `finishTap` puts the pill at the very end of its sweep the instant before
  the photograph. (The sweep could not run inside the transition itself: a layer of the
  transition is painted above the rising window, and a pill sits in the middle of the screen.
  The menu's lines can be layers, because they are gone by then.)
- "Live site" (a new tab) and "Show more" (the list grows): the button is put back to rest
  **at once, without a transition** (`data-snap`, `globals.css`: `transition: none` for the
  moment the state changes) when that cannot be seen: the tab goes away
  (`visibilitychange`), the button scrolls off the screen (`IntersectionObserver`) or leaves
  the page, or the next touch lands somewhere else (`pointerdown` outside it).
- The Send button and the Work page's layout switch do not use it: they have states of their
  own that answer a tap (sending, pressed).
Checked in headless Chrome with real touch events (`Input.dispatchTouchEvent`) at 390px: a
tap sets `data-tapped`, four transitions run, the chip ends filled, a tap elsewhere puts it
back with none running; "Case study" is filled in the photograph; a mouse click never sets
`data-tapped`.

**Text reveals have no mask** (since 2026-12-29), so "Case study" and "Live site", which come in
with the Work frame's text (`RevealItem`), and the contact links are never cut, neither as they
arrive nor as they lean.

**"Live site": the pill's family, with its own twist** (`components/Chip/chip.module.css`,
`LiveSiteLink.tsx`; the owner, 2026-12-06: first "give live site some other quirky yet super
minimalistic animation"; then, of the version that rose from the bottom edge in a straight
line, "I like it, but now it looks too distinctive from our case study button: keep it
unique while keeping our design code"). So it shares everything of the pill's hover that is
design code: the ink is a **circle that grows until it fills the pill** (`::before`,
`clip-path: circle()`, its leading edge an arc), the word changes colour as the edge passes
it, the same 0.5s on the same ease in and out (`--sweep`, `--sweep-ease`, set again in this
file), and leaving draws it back to where it began. What is its own: the circle grows **from
the arrow, at the right** (`--arrow-x`, the arrow's centre), where the pill's grows from its
dot at the left, and there is **no dot at rest** (`circle(0)`: the arrow is the mark); and
the **arrow launches**: the first arrow flies out of the corner it points to (top right)
while a second one slides in from the opposite corner (bottom left), inside a box exactly
the arrow's size that clips both. As the arrow leaves, the ink appears where it was, a dot,
the pill's own dot in effect, and grows from there. The text does not move; the size never
changes. The arrows take 0.7 of the sweep, the second starting 0.28 in, and on the way back
the order reverses (the fill draws back into a dot where the arrow was, and the arrow
returns in its place). The colour change is 0.2 of the sweep long, starting at 0.3 going
in and 0.46 coming out (`--word-delay`, set again when hovered, like the pill's): the ink
starts at the right, so its edge passes the middle of the word at about 40% of the sweep in
and 58% out. Checked in headless Chrome at 1440px by pausing every transition at 60 to
450ms (and 240 to 620ms leaving). Only with a real pointer, and the focus ring has the
same. Reduced motion shows the two end states with nothing between. Both arrows sit in an
`aria-hidden` box: a screen reader gets the text, "Live site (opens in a new tab)".

The Send button keeps its own states (`data-phase`): it is a pill whose hover is the same
sweep, but once it is working (`sending`, `sent`, `failed`) the dot and arrow are gone,
`--pl` and `--pr` are equal so the label layers sit centred, and the fill is the state's.
Its width is the same in every state (measured: 192.4 x 54px in all four at 779px).

## The phone menu

At 768px and below the navbar's links and theme switch are hidden: the bar is the
name and a "Menu" text button (`MobileMenu`, inside the bar), which opens the pages
full screen: About, Work, Let's talk, set big, with the theme under them. Space and
type only. The name and "Close" sit in the same row as the bar, so only "Menu" turns
into "Close". It is only reachable at the top of a page, like the desktop links (the
bar scrolls away with the page).

Redone on 2026-12-06 after the owner's phone review ("the header and menu are too
small and have no breathing space on top", the options "out of reach of the thumb",
"that dot looks more like a bug", "dark and light mode inside the menu"):

- **A roomier bar on phones.** `--bar-top` (the space above the row), `--nav-row` and
  `--bar-font` (globals.css) are each a `max()` of the desktop line and a phone line,
  so a 320px phone gets 26px above a 46px row (a thumb-sized target) set in 21px, and
  they ease down to the desktop's values with no jump. 375px: 72px bar (was 41px), 25.9px
  above, 20.6px type (the name is 1.2 times that, `--bar-name`, since 2026-12-30).
  `--bar-h` is the sum, so the hero, the page titles' tops
  (`--page-title-top - --bar-h`), the 404 page and the menu's own row all follow.
- **Tablets get the same room** (owner, 2026-12-06: a tablet was tighter than a phone,
  because the margin above the bar, `--m`, is 15px at 768px). The space above is now
  `max(--m, 26px - 12px * --p)` and the row `max(36px + 8px * --p, 46px - 12px * --p)`:
  the lines are flatter, so the room holds across tablets and meets the desktop's
  values at about 1020px (space above) and 1440px (row). The type is unchanged
  (`max(17px + 3px * --p, 21px - 30px * --p)`: 17.4px at 768px). Bar height, before and
  after: 768px 52 to 69px, 820px 54 to 68px, 1024px 62 to 67px, 1280px 74 to 76px;
  1440px and up are as they were (82px). The hero is still exactly one screen (820x1180:
  68px bar + 1112px hero).
- **The pages are low and at the right** (`.bottom`): flush with the right edge (the same
  edge "Close" is on), right-aligned, with `max(--edge, 11svh)` under them (about
  90px on an 812px phone): "bottom right but not too bottom right". On a short screen (a
  phone on its side) the links and the spaces shrink so the theme switch is on it too;
  below 28px links it scrolls. The menu covers the whole screen, but what is on it is laid
  out in `100svh`, so nothing under the thumb moves when the browser's bars do.
- **No dot.** The page you are on is the **lighter** link, set with `aria-current`: you
  are already there; the others are what a tap does. A dot after the word read as a stray
  mark. (The desktop bar still has its dot under the current page.) The lighter colour is
  `color-mix(in srgb, currentColor 55%, transparent)`, the text's own colour thinned.
- **The theme is in the menu**, not the bar: the same sun and moon icon (`ThemeToggle`,
  the owner asked for the icon, not words, 2026-12-06), under the pages at the same right
  edge, sized with the bar's text, with a 12px touch area. It is outside the text mask (it
  leans toward the pointer and a mask would clip that). The menu stays open and follows the
  new colours.
- **The theme fades once, with the page.** Nothing in the menu, or anywhere else, fades its
  own colours when the theme changes: the colour tokens themselves fade on
  `<html>` and everything follows in the same frame, the sun and moon included
  (`styles/theme-switch.css`, `lib/switchTheme.ts`; 0.4s, at once with reduced motion). A new
  colour token that differs per theme has to be added there.
  Colours that each faded by themselves drifted apart: a button's words arrived about half a
  second after the button, and on the owner's laptop the page's background followed almost a
  second after the rest (2026-12-30).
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
- **The menu closes by playing its arrival backwards, at the same time as the window
  rises** (owner, 2026-12-06: "a menu closing animation too when the page transitions";
  when the first try faded the whole menu: "why are we fading the menu? Can't we just
  revert the way the fonts are coming to make them disappear?"; and when the page then
  waited for the lines to finish: "it first closes the menu, then it transitions: not
  smooth, I need chained actions"). **Never fade the menu or its text**, and **never make
  the page wait for the menu**: the lines rose out of their masks, so they leave into them,
  and that is part of the transition, not a step before it. Each of the lines is a View
  Transition layer of its own (`globals.css`, "The phone menu's lines": `menu-line-1` is the
  last line, up to `menu-line-5`; the menu has three, so five names are enough for a longer
  list; named there and not in the CSS module, which would rename them). Only the old state
  has them, so each drops by its own height (`menu-line-away`, `translateY(110%)`, 0.24s on
  `cubic-bezier(0.32, 0, 0.67, 0)`, an ease-in: the arrival was an ease-out), the **last line
  first** (0.02s between them), and the layer's `clip-path` is the mask. Everything else in
  the menu (its background, the name, "Close", the theme icon) stays in the old page's
  picture and is dimmed with it as the window rises. A layer is painted above the new page,
  so each line has to be gone before the window has grown over it: they are (the last at
  0.28s, while the window, which sets off 0.12s later when it opens from the menu,
  `FROM_MENU_CLASS`, is still a small box at the bottom; with the first, slower lines "Let's
  talk" floated over the new page. Checked at 390px and sideways at 740px, paused at 60 to
  420ms). The tap changes
  the menu to `instant` (hidden at once, no fade) only once the old page is photographed
  (`onCovered`), so the layers are made from the open menu. Tapping the page you are on,
  Close and Escape are the ordinary close, with its fade, and start no transition.
  (Two earlier tries: the whole open menu as one layer, which had to fade to let the window
  show; then the lines dropping first with the page waiting for them (`lead`), which the
  owner found sequential. Do not go back to either.)
- **Hover** (a real pointer only, `@media (hover: hover)`: a phone has none, and the
  browser pane's mobile emulation reports none either, so test it at a width of 768px
  or less in a normal window, or force it with a class): the pill's own idea. An arrow
  slides in before the word (`.link::before`, an SVG mask so it takes the link's colour)
  and the other pages step back to 30% (`.links:has(.link:hover) .link:not(:hover)`), so
  the one under the pointer is in front. `.links` and `.item` are stretched to the menu's
  full width so each line's mask has room for the arrow. Only the arrow's opacity and
  place move; nothing is left on a transform at rest.
- The links and the theme rise out of their masks in CSS (`transform: none` at rest,
  AGENTS.md section 2), one after another.

## How it is built

- `--bar-h` (globals.css): the navbar is a fixed-height row (`--bar-top` + `--nav-row`,
  both roomier on phones, see "The phone menu"), so the hero is `100svh - var(--bar-h)`.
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
- **Scrolling with the wheel or the trackpad is a slightly heavy glide with momentum**
  (`lib/wheelGlide.ts`, `SCROLL` in `lib/motion.ts`, `SmoothScrollProvider`). The owner tried
  the browser's own scroll and a stiff spring (18 rad/s) side by side and found them smoother
  but too fast: "that smooth yet slightly heavy scroll with velocity effect" (2026-12-29).
  - **Heavy**: the page follows an overdamped spring towards where the wheel has asked it to
    go. `answer` is how soon it sets off, `coast` how slowly it runs out. One notch covers half
    its way in about 0.2s and 90% in just over half a second.
  - **Momentum**: the faster the wheel is rolled, the further each tick carries the page, up to
    half as far again (`SCROLL.momentum`). One notch alone moves it as far as the browser would.
  - **No steps**: the speed is kept from one tick to the next, so a tick changes how the page
    accelerates and never how fast it already goes, and a reversal turns round in one curve.
    (Lenis's own 1.2s tween restarted at full speed on every tick: speed jumps of up to 700 to
    1000px/s in one frame, felt as "jitter", 2026-12-06.) Do not give Lenis a `duration` or
    `easing`: the wheel would go back to that.
  - **How**: Lenis keeps the input work (nested scroll areas, locking, the page's limits);
    `glideWheel` replaces how its private `Animate` object moves, only for an animation started
    without a `duration` (the wheel's), and does nothing if a later Lenis changes that object.
    Slides with a duration (`glideTo`, the in-page links, which pass `SCROLL.anchor`) run as
    before, and a tick in the middle of one carries on from its speed. Reduced motion scrolls
    at once, with no momentum. Touch screens scroll natively.
  - **To measure**: wheel in Playwright (`page.mouse.wheel`) and log `scrollY` on every
    `requestAnimationFrame`.

## Breakpoints (layout only; sizes come from `--p`)

**The home page on every screen** (2026-12-31): the owner approved it in a sketch, kept in the
project's files (`previews/every-screen-sketch/approved`), and the build was compared with it at
13 sizes from 320 to 2560px. Four layouts, by the shape of the screen and not only its width:

| Screen | Media query | Layout |
|---|---|---|
| Phone upright | up to 599px | One column. The portrait is in the hero, the lede at the right, "I help brands" justified in the laptop's seven lines |
| Tablet upright | 600 to 1023px, portrait | Two columns, `--columns` (5vw) apart in every row. The headline, the lede and "I help brands" beside the portrait are one screen with three even spaces (`Hero.module.css`) |
| Phone on its side | up to 480px tall, 560 to 1023px wide | Two columns; each part fits the screen with the browser's bar (280px) |
| Laptop and up | 1024px and up | As described in this file. From about 1400px the small text grows faster, so it is not lost at 2560px |

What is left, a low, wide window under 1024px, follows the table below. Every section is one
`--section-gap` under the one above it; the hero's own bottom edge counts as part of it.

| Width | Layout |
|---|---|
| 1024px and up | The About paragraph and the portrait side by side; the services' names stay beside their photos |
| 900px and up | Hero lede beside the headline, level with its last baseline, in two or three lines |
| 899px and below | Hero lede drops under the headline, right-aligned |
| 768px and below (hero) | The portrait fills the first screen under the lede (also up to 899px, not sideways phones) |
| 769 to 1023px | The first two go one over the other; each service is a row, photo and words |
| 768px and below | Everything stacks (services: name, photo, text; projects: cards, two side by side from 700px). Navbar links are replaced by a "Menu" button (the phone menu, above). |

Why the hero breaks at 900px (it was 1023px): the headline is 100px from about
670px up to 1024px and takes 566px of the width, while the room beside it shrinks
with the screen. The owner shot a window about 946px wide (a laptop at 125% display
scaling), where the lede had dropped under the headline in two lines, and asked for
it to stay level with the headline and be allowed more lines. The hero is now a
two-column grid: the headline's widest line, then the rest for the lede, with a
column gap of 0.4 of the headline's size (at least `--gap`). The lede has no forced
line break: it wraps (balanced) to the column's width and is never wider than 15.5em
(two comfortable lines), so the two-line look of wide screens is unchanged and a
narrower one gets three lines (946px: 3 lines, 95px clear; 900px: 3 lines, 52px
clear; 1024px: 2 lines, 89px clear). Below about 900px even four short lines do not
fit beside it, so it goes under. If the headline or lede copy changes length,
re-measure those gaps.

**A phone on its side** (480px tall at most, 560px wide at least; 2026-12-29) keeps the
lede beside the headline: there is no height to stack them in. The headline is never sized
under 56px by the screen's height (it reached 0px at 667x331); on a shorter screen still,
the hero grows past one screen instead.

**Phones centred the hero vertically until 2026-12-29** (now the portrait fills the
screen under the text, see "The portrait in the hero"; 768px and below, the same switch as the phone
menu; owner, 2026-12-06). The first try centred the text across as well ("get the title
and the subtext on the centre"); the owner meant the **position**, not the alignment:
the headline stays **left-aligned** and the lede **right-aligned** (as the rule above has
them), like the reference's name at the left with its right-hand links (marmiksoni.co on
a phone: the name at the left, the links right-aligned under it, the small text at the
left, the group in the middle of the screen). So the pair sits in the middle of the
**screen**, top to bottom, not of the frame under the bar (that middle is half a bar
lower and reads as low): the frame had `--edge` over the text and `--edge + --bar-h`
under it, and `--hero-extra` counts the bar again so the headline still fits a short
frame. Nothing is sized there: the headline and lede keep their sizes, and bar plus hero
are still exactly the screen. Measured: 375x812 (text 287 to 524, middle 406 of 406,
headline left at 17, lede right edge 355), 320x568 (168 to 400, middle 284 of 284; the
headline 48px, no overflow), 700x360 (bar 50 + hero 310 = 360). Tablets (769 to 899px)
keep the headline at the bottom left and the lede under it at the right; so does
everything above. The reference's own group sits a little above the middle (about 41% of
the height) with no bar above it; ours is on the exact middle of the screen.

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
