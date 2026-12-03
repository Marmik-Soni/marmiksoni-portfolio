# Featured Work Section

**Status: built.** This replaces the earlier two-column card concept (title and image on the
left, details and "Live Site" / "Read Case Study" buttons on the right). The new design is
closer to the "Tennis" reference: a huge title over one wide photo. The build is described in
`docs/FRAME_PLAN.md` ("Work").

## What it is
- The home page shows the first two projects from `src/content/projects.ts`.
- Each project is a block: the title and a small year/role and tagline on top, one wide
  photo (5:2) below.
- The projects scroll normally, one after another. Nothing pins or steps.
- Hovering the photo shows a "See more" label that follows the pointer. Hovering anywhere on
  the project draws an underline under the title. Clicking opens `/work/<slug>`.
- On touch screens and with reduced motion, "See more" stays visible in the photo's corner.

## Case study page (`/work/[slug]`)
- Title, then year, role and what it was built with.
- A wide picture, then the story (the problem, what I did, the result), then more pictures.
- "Visit live site" (only if the project has a `liveUrl`). The "Live Site" button moved here
  from the home page.
- A small, centred "Next project" teaser at the bottom (label, title, modest picture, then an "All work" button), linking on; the last project links back to the first. The contact frame follows.

## Still to do
- Replace the placeholder projects with real ones.
- "Discover all" archive page, if there are ever more than two projects.
- The seamless next-project handoff described in `project-transition-plan.md`. For now the
  next project is a normal link that uses the site's page transition.
