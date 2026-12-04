# Marmik Soni Portfolio – Master Plan & Git Strategy

This document serves as the **single source of truth** for the project's planning, architecture decisions, current state, and roadmap. Any agent or collaborator picking up this project should read this document first.

---

## 1. Context & Background

We started with a custom-built, highly polished pure HTML/CSS/JS template for a personal portfolio. It featured:
- **Trap Font** for editorial typography.
- **Fluid Scaling System**: A custom JavaScript implementation using a Bezier curve to dynamically compute a `--p` CSS variable based on viewport width. All sizing (margins, typography, grid gaps) is mathematically derived from `--p`.
- **GSAP**: For smooth scrolling, stagger text reveals, and page loaders. *(GSAP is now fully free — acquired by Webflow, no licensing restrictions.)*
- **Dynamic Theming**: Light/Dark mode toggles with `localStorage` persistence.

The long-term goal is to migrate this into a **Next.js** application with a CMS (Sanity), proper SEO/AEO/GEO optimization, and componentized architecture.

An initial Next.js migration attempt **failed visually** because the **Fluid Scaling (`--p`) JS logic was not wired up first**. Without `--p` computing dynamically, the entire CSS layout grid collapsed.

To meet immediate job application needs, we **paused the migration**, launched a functional "Coming Soon" page to production, and restructured our Git workflow to allow iterative, safe development.

---

## 2. Git Strategy & Branching Model

- **`main`** ➔ Production (`marmiksoni.co`)
  - **Current State:** Hosts a lightweight, highly-optimized static HTML "Coming Soon" page with editorial layout, custom cursor, social links (Instagram, LinkedIn, Bluesky, Email copy-to-clipboard), responsive mobile/tablet layout, and CSS entrance animations.
  - **Rules:** Protected branch. No direct pushes. Merges only happen via PR from `staging` when a release is completely finalized.
  - **Hosting:** Currently serving `marmiksoni.co`. No Vercel integration — hosting is configured independently.

- **`staging`** ➔ Staging/Dev (`staging.marmiksoni.co`, on Vercel)
  - **Current State:** The Next.js portfolio (V1). All development happens here (see `AGENTS.md`).
  - **Rules:** Integration branch for all new features. Nothing from here reaches `main` until V1 is finished and the owner says so, explicitly.

- **`feature/*`** ➔ Active Development
  - Day-to-day coding, including the Next.js migration, happens here.
  - Branched off `staging`.
  - Merged into `staging` via PR for testing and QA.
  - **Active branch:** `feature/nextjs-migration`

---

## 3. Production ("Coming Soon") — Completed

The static "Coming Soon" page on `main` includes:
- **Clean Architecture:** External `css/style.css`, self-hosted Trap fonts, no external dependencies.
- **FOUT Prevention:** `<link rel="preload">` tags for critical font weights + `font-display: block`.
- **Custom Cursor:** Physics-based cursor with `mix-blend-mode: difference`, velocity stretching, hover scaling on interactive elements. Hidden on touch devices.
- **Clipboard Copy:** Email link copies `hello@marmiksoni.co` to clipboard with visual "copied!" text-swap feedback (no toast).
- **Responsive Layout:** Tablet portrait and mobile use `column-reverse` flex to reorder sections (Name → Socials → Subtext). Entrance animations are sequenced per screen size.
- **Social Links:** Instagram, LinkedIn, Bluesky (all open in new tab), Email (copy to clipboard). Underline slide animation on hover.
- **Subtext:** "New portfolio arriving soon. Available for new opportunities." — lighter gray color (`var(--soft)`) with hover-to-black transition for cursor blend compatibility.

---

## 4. External Services Status

| Service | Status | Details |
|---------|--------|---------|
| **Sanity CMS** | Account created | No project, schema or integration yet. Planned for real projects (see section 7). |
| **Vercel** | Connected | Hosts the site. `staging.marmiksoni.co` for staging (Preview, `staging` branch), `marmiksoni.co` for production (`main`, still the Coming Soon page). |
| **Domain** | Active | `marmiksoni.co`. `hello@marmiksoni.co` is a real mailbox. |
| **Resend** | Working | Sends the contact form's two emails (to the owner, and a confirmation to the visitor). Domain verified, key in `.env.local`. Not yet added to Vercel (see section 7). |

---

## 5. Tech Stack Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Framework | Next.js (App Router) | SSR, file-based routing, React ecosystem |
| Language | TypeScript | Type safety, better DX |
| Package Manager | pnpm | Faster installs, strict dependency resolution |
| Styling | Vanilla CSS (CSS Modules) | Full control, no Tailwind |
| Animations | GSAP (free, Webflow-acquired) | Already battle-tested in legacy code |
| CMS | Sanity (future) | Structured content, real-time preview |
| Linting | ESLint (Next.js config) | Shipped with scaffold |
| Formatting | Prettier (to be added) | Consistent code style |

---

## 6. Next.js Migration Roadmap (Infrastructure-First)

Each phase has a hard-gated checkpoint. **Do NOT proceed past a checkpoint until it's verified.**

### Phase 1: Scaffold Next.js
- **Command:** `pnpm create next-app@latest ./ --typescript --app --src-dir --eslint --use-pnpm --import-alias "@/*" --empty --disable-git`
- Legacy files already preserved at `public/legacy/` for exact reference.
- Copy font files to `public/fonts/` and images to `public/images/`.

### Phase 2: Global Foundation (CSS & Fonts)
- Port all `:root` design tokens, `[data-theme="dark"]` overrides, and base resets into `src/app/globals.css`.
- Map `@font-face` declarations to `/fonts/Trap-*.otf`.
- **Checkpoint:** Browser renders `#F4F4F3` background and Trap font. No FOUT.

### Phase 3: Fluid Scaling Engine (CRITICAL)
- Port the Bezier-based fluid scaling logic into `src/hooks/useFluidScale.ts`.
- Create `<FluidScaleProvider />` client component using `ResizeObserver`.
- Sets `--p` on `document.documentElement` (0 at ≤1024px → 1 at ≥2560px).
- **Checkpoint:** Open DevTools → `<html>` element → verify `--p` scales smoothly on resize. **Do NOT build UI until this works.**

### Phase 4: Theme System
- Implement `<ThemeProvider />` with `localStorage` persistence.
- Inline anti-flash script in `layout.tsx` (`dangerouslySetInnerHTML`).
- `<ThemeToggle />` client component with sun/moon SVG.
- **Checkpoint:** Toggle works, refresh persists, no theme flash.

### Phase 5: Component Assembly & UI
Build components one at a time. Each gets its own CSS Module.

| Component | Type | GSAP? | Notes |
|-----------|------|-------|-------|
| `Navbar` | Client | No | 12-col grid. "Process" nav link kept as placeholder. |
| `Hero` | Client | ✅ | Word stagger + lede fade. `useRef` + `useEffect` for GSAP timeline. |
| `Editorial/About` | Client | ✅ | Parallax image via `requestAnimationFrame` scroll listener. |
| `Services` | Client | No | Hover spotlight (desktop), accordion (mobile). CSS `:has()` dimming. |
| `Contact` | Client | TBD | Currently being designed. Will be built once design is finalized. |
| `Loader` | Client | ✅ | Counter 0→100% + wipe animation. |

**Rules:**
- One CSS Module per component.
- Limit `'use client'` strictly to components requiring GSAP, refs, or event handlers.
- Server Components by default.

### Phase 6: Code Hygiene
- **Prettier:** Add `.prettierrc` with consistent formatting rules (single quotes, trailing commas, 2-space indent).
- **Husky + lint-staged:** Pre-commit hooks that run `eslint --fix` and `prettier --write` on staged files.
- **TypeScript strict mode:** Enable `strict: true` in `tsconfig.json`.
- **Import sorting:** Configure ESLint plugin for consistent import ordering.
- **CSS linting:** Add Stylelint for CSS Module consistency.
- **Bundle analysis:** Add `@next/bundle-analyzer` for monitoring bundle size.

### Phase 7: CI/CD & Deployment
- **GitHub Actions:** Set up CI pipeline:
  - `pnpm install` → `pnpm lint` → `pnpm tsc --noEmit` → `pnpm build` on every PR.
  - Fail the PR if any step fails.
- **Preview Deployments:** Configure Vercel (or alternative) for automatic preview URLs on PRs.
- **Staging Deployment:** Auto-deploy `staging` branch to a staging URL.
- **Production Deployment:** Deploy `main` branch to `marmiksoni.co` on merge.
- **Environment Variables:** Sanity project ID, dataset, and API tokens managed via deployment platform env vars.

### Phase 8: Sanity CMS Integration (Future)
- Initialize Sanity project and define content schemas.
- Create `src/lib/sanity.ts` client configuration.
- Replace hardcoded content with Sanity queries (GROQ).
- Set up Sanity Studio (embedded or standalone).
- Configure preview mode for draft content.

---

## 7. Where we are & what is left (updated 2026-12-04)

**State:** a working prototype on `staging`, locally. Home (hero, work, about, process, footer), `/about`, `/work` (list and grid), `/work/[slug]` case studies, `/contact` (form that really sends email), the page transition, phone menu, light and dark themes, 404, CI (lint, type check, build on every push). Docs for every rule are in `AGENTS.md` and `docs/`. **Nothing from the last stretch of work is committed or pushed yet** (about 39 changed files).

Legend: 🧑 needs the owner (content, accounts, decisions) · 🤖 can be built now.

### A. Get the prototype online (next)
- [ ] 🧑 Add `RESEND_API_KEY`, `CONTACT_FROM`, `CONTACT_TO` in Vercel → Settings → Environment Variables, for Production and for Preview (the `staging` branch). Redeploy if added after a push.
- [ ] 🧑 Say when to commit and push to `staging` (it carries all the uncommitted work).
- [ ] 🧑 Send one real message on `staging.marmiksoni.co` and check both inboxes.

### B. Before anyone is told about the site
- [ ] 🤖 **Spam protection** for the contact form (owner: "later"). The form can currently make `hello@marmiksoni.co` email its fixed note to any address. Add a rate limit and a CAPTCHA such as Cloudflare Turnstile; the hidden honeypot field is already there.
- [ ] 🤖 **SEO, AEO & GEO**: the whole of section C below. At minimum, before launch: the metadata and icon basics, `sitemap.xml`, `robots.txt`, and keeping `staging.marmiksoni.co` out of search results.
- [ ] 🤖 **Custom email templates** (section D): the plain-text emails work, so this is polish, but visitors see the confirmation, so do it before launch.
- [ ] 🤖 Tests for the pieces that can fail quietly: `validateContact`, `composeEmail`, `firstNameOf`, `isPlainAddress`, `sendEmail` (it already takes a fetch to stub).

### C. SEO, AEO & GEO
Three layers of one job: **SEO** gets pages found and ranked by search engines; **AEO** (answer engines) gets a clear, quotable answer shown in snippets, voice and "People also ask"; **GEO** (generative engines) gets the owner named and cited by ChatGPT, Perplexity, Gemini, Claude and Copilot. They share one base: real, specific, plainly written facts that a crawler can read without running any JavaScript. The wording is the owner's (no invented claims, no keyword stuffing); the code is mine.

*SEO: the technical and on-page base*
- [ ] 🤖 A title template and a unique title and description for every page, `metadataBase`, canonical URLs, Open Graph and Twitter cards with images (a default, plus one per project). Today `layout.tsx` has one generic title and description for the whole site.
- [ ] 🤖 Icons: wire `favicon.svg` into the app (it is at the repo root) and add the Apple touch icon and web manifest.
- [ ] 🤖 `sitemap.xml` (the pages and every project, with `lastmod`) and `robots.txt`; the Coming Soon page had both. A `noindex` for the 404.
- [ ] 🤖 **Keep staging out of search**: confirm `staging.marmiksoni.co` answers with `noindex` (do not assume Vercel does it for a custom domain on a Preview) and robots disallow there; production only is indexable.
- [ ] 🤖 Markup audit: one `h1` per page, headings in order, landmarks, real `alt` text on every image (the project images need real descriptions, not "Placeholder"), links that say where they go. The reveal animation must never leave text hidden if JavaScript fails.
- [ ] 🤖 One host and one URL shape: `www` to the bare domain, one trailing-slash rule, and clean project URLs (`/work/[slug]` already).
- [ ] 🧑 Search Console, Bing Webmaster Tools, Clarity and the rest: see "Search and analytics tools" below.
- [ ] 🧑 The case studies are the pages that can rank: each needs real text of its own (see E). Thin or placeholder pages should stay `noindex` until they are real.

*AEO: be the quotable answer*
- [ ] 🧑 A short, plain statement of who the owner is, what they do, who for, where they work from and how to hire them, in their own words (the Coming Soon page positioned them as a premium "Web Designer & Developer": start from that). Used as the About lede, the meta description and the structured data, so all say the same thing.
- [ ] 🤖 Structured data (JSON-LD): `Person` and `ProfessionalService` (name, URL, `email`, `sameAs` the LinkedIn and Bluesky profiles, time zone and country, `knowsAbout`), `WebSite`, `BreadcrumbList` and a `CreativeWork` for each case study. The Coming Soon page's `OfferCatalog` listed services; those need the owner's confirmation, since the services on the home page were dropped as invented.
- [ ] 🧑 Optional: a few real questions people ask before hiring ("What do you charge?", "How long does a site take?", "Do you work with startups?") answered in two or three plain sentences each, on `/about` or a small page. Written as visible text first; `FAQPage` markup is only a bonus (Google now shows FAQ rich results for few sites).
- [ ] 🤖 Keep the owner's name, role and email exactly the same everywhere (site, schema, LinkedIn, Bluesky, Resend sender): consistency is how engines decide it is one entity.

*GEO: be citable by AI answers*
- [ ] 🤖 **Check what an AI crawler sees**: most do not run JavaScript, so fetch each page's raw HTML and confirm the real text is in it (it is server-rendered today; Sanity content must be too, never fetched in the browser).
- [ ] 🧑 Decide the crawler policy, then 🤖 write it into `robots.txt`: allow the search and answer bots (OAI-SearchBot, PerplexityBot, Google and Bing) and decide separately whether to allow the training bots (GPTBot, ClaudeBot, Google-Extended, CCBot).
- [ ] 🤖 Add an `llms.txt` (a short, plain list of the site's pages and what each says). Cheap; no engine promises to use it yet.
- [ ] 🧑 Facts engines can verify and quote: real numbers and dates in the case studies, named clients where allowed, the two Google certificates linked to their credential pages, and the same bio on LinkedIn, Bluesky and any other profile (GitHub, Behance, Dribbble: the owner's call).
- [ ] 🧑 Mentions elsewhere help more than anything on the site: a case study posted on LinkedIn, a listing or feature from a design site or directory, a guest piece. Link them back and into `sameAs`.
- [ ] 🤖 Freshness: `lastmod` in the sitemap and a visible date on each case study.
- [ ] 🧑 After launch, every month or so ask ChatGPT, Perplexity, Gemini and Claude "who is Marmik Soni, web designer" and a few client-style questions, note what is said and what is wrong, and fix the source (a page, a profile, the schema).

*Search and analytics tools*
The Coming Soon page was already sent to Google Search Console (the changelog says its sitemap and robots were deployed for that), so a property for `marmiksoni.co` probably exists. Check before creating another. Indexing is slow (days to weeks) and cannot be forced; the tools show what Google and Bing see and why a page is left out.
- [ ] 🧑 **Google Search Console.** Use a *Domain* property, verified by a DNS TXT record at the registrar (no code, survives every redeploy; it also covers `staging.`, which is fine because staging is `noindex`). Add the owner's Google account, turn on the email alerts.
- [ ] 🧑 After launch: submit `https://marmiksoni.co/sitemap.xml`; run URL Inspection on the home page, `/work`, `/about`, `/contact` and each real project and press "Request indexing"; check the Pages report for "not indexed" reasons and fix them (a blocked page, a duplicate, "discovered, not indexed" usually means thin content). Never submit staging.
- [ ] 🧑 Read the Performance report (queries, impressions, clicks, average position), the Core Web Vitals report and the structured-data checks (a broken `Person` or `BreadcrumbList` shows here) every month, and note what changes.
- [ ] 🧑 **Bing Webmaster Tools**: import the site from Search Console in one click (no new verification), submit the sitemap. This matters beyond Bing: Bing's index feeds Copilot, ChatGPT search and DuckDuckGo.
- [ ] 🤖 **IndexNow** (Bing and others): one key file on the site, and a ping when a page changes (from the Sanity publish webhook once that exists), so Bing hears about new case studies at once instead of waiting to crawl.
- [ ] 🧑 **Microsoft Clarity** (free heatmaps, scroll depth and session recordings) shows where visitors stop reading and what they tap, which no other tool here does. Cost: it sets cookies, so visitors in the UK, EEA and Switzerland need a consent choice, and the contact form's fields must be masked (`data-clarity-mask`). Recommendation: add it only after the privacy page and a consent decision, and only in production. Skip it if the owner does not want a consent banner.
- [ ] 🤖 **Vercel Speed Insights** (`@vercel/speed-insights`): real-visitor Core Web Vitals per page, next to the Vercel Analytics that is already installed. Cookie-free.
- [ ] 🧑 Google Analytics 4 is optional: Vercel Analytics, Search Console and Clarity already cover pages, search and behaviour. It adds cross-site audiences and conversion goals, and needs consent in the EEA. Decide whether anything is missing before adding it.
- [ ] 🤖 Events worth counting (in Vercel Analytics, plus Clarity if used): contact form sent, email address copied, Intro Call clicked, project opened.
- [ ] 🤖 Every tool loads **only in production** (`VERCEL_ENV === 'production'`), so staging visits and local testing never pollute the numbers.
- [ ] 🧑 A short monthly routine: Search Console (errors, queries), Bing, Clarity (where people leave), Speed Insights (anything slower than last month), and the AI answer check from the GEO list.

### D. Custom, responsive email templates
Today both emails are plain text (on purpose: nothing a visitor types can be read as HTML). Plain text works everywhere but looks like nothing. The aim: two emails that look like the site, read well from a 320px phone to a desktop mail app, in light and dark, and still arrive as plain text where HTML is blocked. The words of the confirmation are my draft (`emails.confirmation` in `contactCopy.ts`); the owner edits them.

- [ ] 🧑 Choose the look: quiet and typographic (a text wordmark, generous space, the site's ink and canvas colours, one button) or richer. Recommendation: quiet, as the site is. If a logo image is wanted it must be a PNG (Gmail does not show SVG).
- [ ] 🤖 Pick the tool. Recommendation: **React Email** (`@react-email/components` and `render`), which fits this React and TypeScript stack, has a local preview, and which Resend works with directly. The alternative is hand-written MJML or table HTML. Either way the templates live next to the copy so wording stays one-file edits.
- [ ] 🤖 One shared layout: table-based, 600px at most and fluid below, a bulletproof button, a hidden preheader line (the grey preview text in the inbox list), `color-scheme` plus `prefers-color-scheme` dark colours, a system font stack (Trap and Satoshi do not load in most mail apps, so the look comes from space and size, not the typefaces), and meaningful `alt` on any image.
- [ ] 🤖 **Template 1, to the owner**: name, email (as a `mailto:` link), organization, needs and the message in a clean card with line breaks kept, the time it arrived and a "Reply" button. Everything the visitor typed is escaped, never inserted as HTML. Reply-To stays the visitor.
- [ ] 🤖 **Template 2, to the visitor**: the confirmation in the owner's wording, the first-name greeting, a signature, and perhaps one link (the Intro Call; the owner decides). It still never repeats what they wrote.
- [ ] 🤖 Send both an `html` and a `text` part (`sendEmail` takes only text today), so clients that block HTML, and spam filters, still get a proper plain version.
- [ ] 🤖 Test: local preview, then real sends to Gmail (web and app, light and dark), Outlook (the desktop app is the hardest: it renders with Word), Apple Mail on an iPhone, and Yahoo. Check at about 320px, with images blocked, and that SPF, DKIM and DMARC all pass ("Show original" in Gmail), and a spam score (mail-tester.com or similar).
- [ ] 🧑 Check the DNS has a DMARC record (Resend verifies SPF and DKIM; DMARC is a separate record and improves delivery to Gmail and Yahoo).
- [ ] 🤖 Any image must have an absolute URL that exists when the email is sent (staging mail from the staging domain, production from `marmiksoni.co`); better, use none in the first version.
- [ ] 🤖 Small and optional: a `[staging]` tag in the owner's subject when not in production (Vercel's `VERCEL_ENV`), so test messages are never mistaken for real enquiries.

### E. Real content
- [ ] 🧑 **Real projects** (owner plans Sanity, see F): titles, year, role, a real location, a short description, three case-study sections (the need, the work, the result with real numbers) and real images. All nine projects are stand-ins and every image is a placeholder; keep project photos landscape (3:2).
- [ ] 🧑 The **third achievement** (the Google certificates are real; the third is a flagged placeholder).
- [ ] 🧑 A **portrait photo**: the current file is only 1024px, soft on a 1920px screen. A larger original also lets the About page use the reference's parallax.
- [ ] 🧑 Review the **Process** wording (`src/content/process.ts`, my draft, never reviewed) and any other wording the owner has "other plans" for. Copy lives in `src/content/` and `contactCopy.ts`, so edits are one-file changes.

### F. Sanity CMS (account exists, nothing built)
- [ ] 🤖 Project and schema: projects (title, slug, year, role, location, description, cover, case-study sections, gallery with tone and fit), then achievements; maybe About copy later.
- [ ] 🤖 A Sanity client, GROQ queries and typed results; `projects.ts` becomes the fallback and the shape the schema copies.
- [ ] 🤖 Studio (embedded at `/studio` or standalone), draft preview mode, and a webhook that revalidates pages when something is published.
- [ ] 🧑 Create the Sanity project, dataset and API tokens; add the ids and tokens to `.env.local` and Vercel.
- [ ] 🤖 Images from Sanity through `next/image` (the "static imports" rule in `AGENTS.md` needs a section for CMS images).

### G. Quality pass (once real content is in)
- [ ] 🤖 Real devices and browsers: iPhone Safari, Android Chrome, Firefox, desktop Safari. The page transition, `SplitText`, Flip and the smooth scroll are the likely trouble spots.
- [ ] 🤖 Speed (Lighthouse, LCP and layout shift on the home page and `/work`), image weights, and a bundle check.
- [ ] 🤖 Accessibility: keyboard path through the form, the phone menu and the page transition; focus after a transition; contrast on the light theme (the grey labels); reduced motion everywhere.
- [ ] 🤖 A sweep of every page in both themes at 320, 768, 1024, 1440 and 2560px.
- [ ] 🤖 Small known loose end: at 320px "* Required" wraps onto two lines beside the Send button.

### H. Launch (only on the owner's explicit word)
- [ ] 🧑 Decide the day. `main` stays the Coming Soon page until then.
- [ ] 🧑 Production env vars on Vercel (separate Resend key if wanted); confirm `marmiksoni.co` points at the Vercel project.
- [ ] 🧑 Merge `staging` into `main` (by pull request). Never before V1 is finished and approved.
- [ ] 🤖 After launch: the Search Console and Bing steps in section C (sitemap, request indexing for the key pages, IndexNow), send a real message through production, check the OG previews on LinkedIn and WhatsApp.

### I. Housekeeping (low priority)
- [ ] 🤖 `CHANGELOG.md` and the roadmap in section 6 are out of date (written before the build); trim them to what is still useful.
- [ ] 🤖 Phase 6 extras that were planned and never added: Stylelint, import sorting, the bundle analyzer. Optional.
- [ ] 🤖 `codebase-context.md` is a 7,700-line dump; decide whether it is still worth keeping.

---

## 8. Key Lessons Learned

1. **Infrastructure before UI.** The first migration attempt failed because we jumped straight to components without wiring up the fluid scaling engine. The entire CSS system depends on `--p`.
2. **Checkpoint-gated phases.** Never proceed past a phase until its checkpoint passes. This prevents cascading failures.
3. **Legacy reference files are sacred.** The `public/legacy/` directory is our pixel-perfect reference. Never modify these files.
