# Marmik Soni's Portfolio

The source of [marmiksoni.co](https://marmiksoni.co): a Next.js site with GSAP text reveals,
Lenis smooth scrolling, a masked-window page transition and a contact form that emails through
Resend.

## Run it

You need Node 24 and pnpm (the version is pinned in `package.json`, `packageManager`).

```sh
pnpm install
pnpm dev          # http://localhost:3000
pnpm build        # production build (also writes next-env.d.ts, which tsc needs)
pnpm exec tsc --noEmit
pnpm lint
pnpm test:unit    # the contact form's rules
pnpm test:browser # text must not move after it appears; needs `pnpm build` first
```

The browser tests need Playwright's Chromium once: `pnpm exec playwright install chromium`. They
start their own server without an email key, so no test can send an email.

`tests/browser/known-bugs.spec.ts` has a test per bug found in a review. One marked `test.fail()` is
still there: CI passes while it fails, and asks for the mark to be deleted once it is fixed. Write
a new one the same way: say what a visitor must get, not how the code does it, and see it fail
before the fix.

For the contact form to send, copy `.env.example` to `.env.local` and fill it in (it explains
each variable). Without a key the form sends nothing and offers the visitor an email link.

## Branches

- `main` is the public "Coming Soon" page only. Nothing is merged into it until the site is
  finished and the merge is asked for.
- `staging` is where the site is built. It deploys to staging.marmiksoni.co on Vercel.

Commits follow Conventional Commits (commitlint). A pre-commit hook runs eslint and prettier on
the staged files. CI runs lint, the build, the type check and the tests
on every push to `staging` and every pull request into it.

## Where things are

```
src/
  app/          pages (/, /about, /work, /work/[slug], /contact), the layout, globals.css
  components/   one folder per component, each with its CSS module
  content/      the words: projects, site details, the contact form's copy
  hooks/        useFluidScale, useMagnetic, useHydrated
  lib/          motion values (motion.ts), GSAP setup, fonts, contact rules and email
  styles/       the global stylesheets globals.css imports, in cascade order
public/
  fonts/        Trap and Satoshi, 400 and 500, woff2
  images/
tests/          unit (contact form rules) and browser (text shift) tests, run by Playwright
docs/           how and why things are built (read before changing them)
```

## Read before changing

- [`AGENTS.md`](AGENTS.md): the project's rules (images, fonts, motion, sizing, layout).
- [`docs/BEZIER_FLUID_SCALING.md`](docs/BEZIER_FLUID_SCALING.md): `--p`, the one curve every
  size follows.
- [`docs/FRAME_PLAN.md`](docs/FRAME_PLAN.md): the frames, spacing, titles, breakpoints, the
  footer curtain and the contact page.
- [`docs/TEXT_REVEAL.md`](docs/TEXT_REVEAL.md): the text reveal, the page transition and the
  form's roll.
