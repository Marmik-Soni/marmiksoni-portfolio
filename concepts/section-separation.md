# Section separation: what the three reference sites do

Studied while planning how the home page's sections are told apart. Only the
method is borrowed. The wording and the look are our own.

## The sites

**Richard Ekwonye.** No lines or colours. Separation is whitespace (about 15vw
above and below a section) plus a small "01/" label row at the top of each one.

**Dennis Snellenberg.** Whitespace (about 15vw of section padding), 1px hairlines
under small labels, and big colour blocks (grey hero, dark footer) at the very
start and end of the page.

**Kononenko Group.** Whitespace (7 to 9vw) and full-width photo bands. Small
labels on the left beside large statements. The last chapters flip to black.

## What they share

1. Whitespace carries most of the work: one generous, repeated gap.
2. Colour changes are saved for the ends of the page.

## What we decided

We tried the lines and "01/ About" labels as well, and the owner rejected them
as ugly: "adequate space solves our design". So the home page uses space only.
`--section-gap` and `--block-gap` in globals.css; rules in docs/FRAME_PLAN.md,
"Sections". Do not bring lines or labels back.

## Not done (optional)

An inverted (dark) contact frame, as on Dennis and Kononenko. It needs a second
colour scheme for that one frame and care with the theme toggle and the page
transition.
