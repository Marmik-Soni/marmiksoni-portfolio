> **Update:** the card-rise transition described below was later replaced, first by a soft lift-and-fade and then by a masked window that opens from the bottom centre. See `docs/TEXT_REVEAL.md`, "Page transition".

# Seamless Page Transitions Concept

This document outlines the architectural plans for two distinct types of seamless page transitions inspired by fluid.glass.

## 1. Infinite-Scroll Case Study Transitions (Scroll-Through)
When reaching the end of a project case study, the next project appears to be directly below it, allowing a seamless scroll into the next route without any loading screens.

### How It Works
- **Teaser Block as Hero**: The current case study ends with a teaser block that is a pixel-identical replica of the next project's hero section (same component, image URL, dimensions).
- **Preloading**: Next.js prefetches the data and images for the next project while the user is still reading the current one.
- **Scroll Trigger Swap**: A GSAP `ScrollTrigger` detects when the teaser block fully fills the viewport. At this exact moment, a Next.js route change (`router.push(href, { scroll: false })`) fires.
- **Scroll Reset**: As the new page mounts, the scroll position is instantly reset to `0` (or `lenis.scrollTo(0, { immediate: true, force: true })`). Because the outgoing footer and incoming hero are identical, the user perceives continuous pixels with no visual jump.

### Implementation Setup (Next.js App Router)
```tsx
'use client'
import { useLayoutEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export function NextProject({ next }: { next: Project }) {
  const router = useRouter()
  const ref = useRef<HTMLElement>(null)
  const fired = useRef(false)
  const href = `/projects/${next.slug}`

  useLayoutEffect(() => {
    router.prefetch(href)
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: ref.current,
        start: 'top bottom',
        end: 'bottom bottom',
        onUpdate: (self) => {
          if (self.progress > 0.999 && !fired.current) {
            fired.current = true
            router.push(href, { scroll: false })
          }
        },
      })
    }, ref)
    return () => ctx.revert()
  }, [href, router])

  return (
    <section ref={ref} style={{ height: '100vh' }}>
      <ProjectHero project={next} />
    </section>
  )
}
```

### Next.js Gotchas
1. **No `loading.tsx`**: Skip `loading.tsx` for these routes, as displaying a fallback breaks the illusion.
2. **Component Reuse**: In dynamic routes (`[slug]`), React might reuse the component instance instead of remounting. Fix this by adding `key={slug}` to the page component.
3. **Exact Asset URLs**: Ensure image `src`, `width`, `quality`, and `sizes` match exactly to avoid double downloads and flashes.
4. **ScrollTrigger Refresh**: Always call `ScrollTrigger.refresh()` and reset smooth scrolling (e.g., Lenis) after the transition.

---

## 2. Modal/Pop-Out Route Transitions (Navigation Menu)
When a user clicks a top-level navigation link (e.g., "Projects"), a small card smoothly pops out from below, expands to cover the viewport, and then reveals the new route underneath.

### How It Works
1. **Offscreen Card**: A fixed, full-size element exists in the root layout, initially scaled down (e.g., 60%) and positioned offscreen below.
2. **Intercepted Navigation**: Clicking a link prevents default routing and starts a GSAP timeline.
3. **Card Rise & Scale**: The card moves up into the viewport and scales to 100% to fully cover the screen. Simultaneously, the current page scales down slightly (0.94) and dims to create depth.
4. **Route Swap Underneath**: Once the screen is covered, the actual Next.js route change executes.
5. **Card Exit**: The card slides away to reveal the new page.

### Recommended Library: `next-transition-router`
For these enter/exit transitions in the Next.js App Router, the `next-transition-router` library is highly recommended to handle the complex timing of when a page unmounts without writing complex custom wrapper hacks.

```tsx
"use client";
import { useRef } from "react";
import { TransitionRouter } from "next-transition-router";
import gsap from "gsap";

export function Providers({ children }: { children: React.ReactNode }) {
  const card = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);

  return (
    <TransitionRouter
      leave={(next) => {
        gsap.timeline({ onComplete: next })
          .set(card.current, { display: "block", yPercent: 100, scale: 0.6, borderRadius: 24 })
          .to(card.current, { yPercent: 0, duration: 0.7, ease: "power3.out" })
          .to(card.current, { scale: 1, borderRadius: 0, duration: 0.6, ease: "power3.inOut" }, "-=0.25")
          .to(page.current, { scale: 0.94, opacity: 0.6, duration: 0.8, ease: "power2.inOut" }, 0);
      }}
      enter={(next) => {
        window.scrollTo(0, 0);
        gsap.set(page.current, { scale: 1, opacity: 1 });
        gsap.to(card.current, {
          yPercent: -100, duration: 0.8, ease: "power3.inOut",
          onComplete: () => { gsap.set(card.current, { display: "none" }); next(); },
        });
      }}
    >
      <div ref={page}>{children}</div>
      <div ref={card} style={{ position: "fixed", inset: 0, display: "none", zIndex: 100 }} />
    </TransitionRouter>
  );
}
```

### Caveats & Setup
- Must use the library's provided `Link` component instead of `next/link`.
- Pin the library version since it's currently in beta.
- Back/forward browser navigation does not trigger these transitions.


---

## Raw Chat Transcript

# Seamless case study transitions in fluid.glass

**Created:** 10/2/2026 11:16:36  
**Updated:** 10/2/2026 12:17:49  
**Exported:** 10/2/2026 17:05:05  
**Link:** [https://claude.ai/chat/9f776abf-fb0f-4e80-b495-fd622068876a](https://claude.ai/chat/9f776abf-fb0f-4e80-b495-fd622068876a)  

## User:

> 10/2/2026 11:16:37

Hey so uh, I wanted to talk to you about a certain transitioin thingy they do in fluid.glass website when a project case study ends and user wants to see 2nd one.

Let me describe how it works, 
Case study one buttom comes, you just scroll down and it just transits smoothly to project 2 without anything, no loader, no nothing. Like it's a part of the page itself.
Like how does this even work ?

## Assistant:

> 10/2/2026 11:16:47

> Explaining a website transition effect's details.
>
> - Explaining a website transition effect's details.
> - **Done**

This pattern is usually called **infinite-scroll page transitions** or "next project" scroll-through. I haven't looked at fluid.glass's source, so this is the general technique, but it's almost certainly one of two things.

**1. The next project is already in the DOM (most likely).**
The next case study is rendered just below the current one, often with its hero section as the footer of the page you're on. As you scroll, the next hero grows to fill the viewport, and once it does, the site swaps the real route to project 2 and resets the scroll position, with no visible jump. The "no loader" part comes from preloading: the next project's data, images, and assets are fetched while you're still reading project 1, so the content is there before you reach it.

The sequence usually goes:
- Prefetch project 2's data and media while you're on project 1.
- Render a "next project" teaser block at the bottom that looks exactly like project 2's hero.
- Detect when it fills the screen, using IntersectionObserver or a scroll progress value from GSAP ScrollTrigger or Lenis.
- Swap the content, update the URL with `history.pushState`, and reset scroll to 0 in the same frame. This works seamlessly because the old footer and the new hero are visually identical.

**2. A proper page transition, with the scroll as the trigger.**
Another approach is a library like Barba.js or the View Transitions API, with a scroll threshold that fires the navigation. The outgoing and incoming pages cross-fade or translate while the new page is already prefetched.

The key idea in both cases is that **the "transition" isn't a transition at all.** The end of page 1 and the start of page 2 are made to look pixel-identical, so the swap happens invisibly in the middle.

To see which one they use, open DevTools and watch the Network tab as you approach the end of a case study. If requests for the next project's images or data fire before you reach the bottom, it's preloading. Then check whether the Elements panel shows project 2's markup already sitting below project 1.

If you're thinking of building this yourself, tell me your stack (React with Next.js, I assume?) and I can sketch the implementation. I can also fetch the site and look at how it's actually built if you'd like.

## User:

> 10/2/2026 11:21:30

No, barba.js does not work with next.js
i think 1. is what we're looking for.
But dig deeper for me please.

## Assistant:

> 10/2/2026 11:22:32

> Finding a page-transition setup that works with Next.js.
>
> - Finding a page-transition setup that works with Next.js.
> - **Done**

Fair point on Barba.js. It manipulates the DOM directly, which fights React's reconciliation and the Next.js router. Let me look at how fluid.glass is actually built.

> Fetched page
>
> - [Bespoke Architectural & Structural Glazing UK (fluid.glass)](https://fluid.glass)
> - **Done**

The homepage tells me the CMS is Storyblok and the agency is Exo Ape, which matters later. Now a case study page, to see what sits at the bottom.

> Investigating how the orchard-house page links to the next project.
>
> - [Orchard House: Coastal Glazing, West Sussex (fluid.glass)](https://fluid.glass/projects/orchard-house)
> - Investigating how the orchard-house page links to the next project.
> - **Done**

That confirms the pattern. One more check, in case Exo Ape has written about how they built the site.

> Researching an award-winning site's design and tech stack.
>
> - Exo Ape Fluid Glass website case study
> - Researching an award-winning site's design and tech stack.
> - **Done**

Exo Ape's own site used Nuxt, which is a useful data point. The Awwwards page has a "Technologies & Tools" section the snippet cut off, so I'll check whether it lists the stack for this one.

> Citing sources and polishing the detailed tech-stack answer.
>
> - [Fluid Glass - Awwwards SOTD (awwwards.com)](https://www.awwwards.com/sites/fluid-glass)
> - Citing sources and polishing the detailed tech-stack answer.
> - **Done**

Option 1 is confirmed, and I found a few things you can build from.

**What I verified**
- The case study HTML for Orchard House ends with the next project's name (Woodchester House) and its hero image. Only the title and hero are rendered there, not the whole next case study, so it's a lightweight teaser block.
- The current hero and the teaser image both use the same 2110x2600 Storyblok transform. That's deliberate. The teaser is the next page's hero, so the browser already has the exact image cached when the swap happens.
- It was built by Exo Ape, and Awwwards lists Nuxt.js, GSAP and Vercel for it. Exo Ape's own site used Nuxt for route-based page transitions. So this is a Vue site, but the technique ports straight to Next.js.

I can't see their JS bundles, so the exact scroll trigger below is my inference, not something I read in their code.

**How the handoff works**
1. **The teaser is the next hero.** It uses the same component, size, image URL and title position as the real hero. For a short stretch, the footer and the next page's first frame are the same picture.
2. **It reaches full viewport as you scroll.** The block fills the screen when you hit the bottom, probably with a scrubbed GSAP ScrollTrigger (scale, clip or parallax) as it comes in.
3. **The route changes at the end of the scroll.** At about 100% progress, a navigation fires.
4. **Scroll resets before first paint.** The new page mounts and jumps to `scrollTop = 0`. Because frame A and frame B are identical, the eye sees nothing.

The effect is continuity of pixels, not a transition. That's why there's no loader. The next hero's data and image were already available when you arrived.

**Next.js (App Router) version**

```tsx
'use client'
import { useLayoutEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
gsap.registerPlugin(ScrollTrigger)

export function NextProject({ next }: { next: Project }) {
  const router = useRouter()
  const ref = useRef<HTMLElement>(null)
  const fired = useRef(false)
  const href = `/projects/${next.slug}`

  useLayoutEffect(() => {
    router.prefetch(href)
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: ref.current,
        start: 'top bottom',
        end: 'bottom bottom',
        onUpdate: (self) => {
          if (self.progress > 0.999 && !fired.current) {
            fired.current = true
            router.push(href, { scroll: false })
          }
        },
      })
    }, ref)
    return () => ctx.revert()
  }, [href, router])

  return (
    <section ref={ref} style={{ height: '100vh' }}>
      <ProjectHero project={next} /> {/* same component the real page uses */}
    </section>
  )
}
```

On the project page itself, reset scroll before paint:

```tsx
useLayoutEffect(() => {
  window.scrollTo(0, 0) // or lenis.scrollTo(0, { immediate: true, force: true })
}, [])
```

**Gotchas that will bite you**
- **Image URL must match exactly.** If you use `next/image`, the teaser and the real hero need identical `src`, `width`, `quality` and `sizes`. Otherwise Next generates two different optimized URLs and you get a flash at the swap.
- **Test with a production build.** `next dev` doesn't prefetch the way production does, so the swap will look janky locally. Use `next build && next start`.
- **Keep the scroll smoother in the root layout.** If you use Lenis, it should survive navigation. Create GSAP triggers inside `gsap.context` or `useGSAP` so they clean up on unmount.
- **Guard against double-firing.** The `fired` ref above does this. You may also want to stop Lenis briefly during the swap.

**Alternative: no route change at all**
You could render project 2 in full below project 1, then update the URL with `history.replaceState` when it reaches the top. That avoids navigation entirely, but the DOM gets heavy and state management is messier. Fluid.glass appears to use the lighter teaser approach.

**To verify the parts I couldn't see**
- Open DevTools → Network and scroll to the end of a case study. The next hero image should show as cached rather than freshly downloaded at the swap.
- In Elements, find the footer block and check whether its height is `100vh` and what it animates.
- Watch the URL bar at the handoff to see whether it's a `pushState` or a full route change.

Want me to build a minimal working demo of this in Next.js with two fake projects?

---

**Sources:**

- [exo ape wins site of the month may 2022](https://www.awwwards.com/exo-ape-wins-site-of-the-month-may-2022.html)
- [The Creative Pass Watch all courses for just $12/month](https://www.awwwards.com/exo-ape/)
- [Fluid Glass](https://www.awwwards.com/sites/fluid-glass)
- [fluid window brochure](https://a.storyblok.com/f/287789457689273/x/d7e7304c74/fluid-window-brochure.pdf)
- [mediatum.ub.tum.de](https://mediatum.ub.tum.de/doc/1251319/document.pdf)
- [fluid glass floor brochure](https://a.storyblok.com/f/287789457689273/x/5b17e7a086/fluid_glass_floor_brochure.pdf)
- [fluid glass link brochure](https://a.storyblok.com/f/287789457689273/x/c7d2c8c22b/fluid-glass-link-brochure.pdf)
- [fluid x vertical brochure](https://a.storyblok.com/f/287789457689273/x/ca2824b4ed/fluid_x_vertical_brochure.pdf)
- [fluid glass floor brochure](https://a.storyblok.com/f/287789457689273/x/3223bf3e9c/fluid-glass-floor-brochure.pdf)

## User:

> 10/2/2026 11:31:47

Most important question. Will this work in a next.js project ?

## Assistant:

> 10/2/2026 11:31:57

> Weighing feasibility and flagging the unverified, sketch-level code.
>
> - Weighing feasibility and flagging the unverified, sketch-level code.
> - **Done**

Yes, it works in Next.js. Nothing in it depends on Vue or Nuxt: it uses a normal route change, a scroll trigger, and an identical frame on both sides. I haven't run my exact code, so treat it as a sketch, and a few Next.js-specific things decide whether it feels seamless or glitchy.

1. **The new page must be ready before you navigate.** In the App Router, the old page stays on screen until the new route's data arrives, which is what you want. But if that route segment has a `loading.tsx`, users will see the fallback and the illusion breaks. Skip `loading.tsx` for project routes. Also, prefetching of dynamic routes is only partial unless the pages are static, so use `generateStaticParams` for your projects. Both only behave properly in a production build.

2. **React may reuse your component instead of remounting it.** Moving from `/projects/a` to `/projects/b` can keep the same component instance alive, because it's the same `[slug]` route. Then your scroll-reset effect with `[]` won't rerun, and the `fired` ref stays `true`, so the next handoff never triggers. Fix it by keying on the slug, either `key={slug}` on the page content or `[slug]` in the effect's dependency array.

3. **ScrollTrigger needs a refresh after the swap.** The new page has a different height, so call `ScrollTrigger.refresh()` after it mounts. If you use Lenis, also reset it with `lenis.scrollTo(0, { immediate: true, force: true })`, not just `window.scrollTo`.

Even with all three right, expect an hour or two of tuning to get the swap pixel-perfect, usually around image decode timing and the hero's exact dimensions. That tuning is normal for this effect, and it isn't a sign Next.js can't do it.

## User:

> 10/2/2026 11:35:20

Okay good.
Now let's talk about their perfectly made page transitons.

## Assistant:

> 10/2/2026 11:35:39

> Researching fluid.glass's page transition effects.
>
> - Researching fluid.glass's page transition effects.
> - **Done**

Let me see what's documented about them first.

> Reviewing available details on the Fluid Glass design elements.
>
> - [https://www.awwwards.com/inspiration/wipe-transition-on-scroll-fluid-glass](https://www.awwwards.com/inspiration/wipe-transition-on-scroll-fluid-glass)
> - Fluid Glass Awwwards mask wipe transition on scroll
> - Reviewing available details on the Fluid Glass design elements.
> - **Done**

I can describe what's documented, but I can't watch the transitions. My tools read page text and markup, not animation, and the Awwwards listings for fluid.glass are video-only. Here is what I can say.

**What's documented**
- Awwwards lists these highlight elements for the site: a product detail page, the menu, a process component, a showroom section, an intro animation, and a mask wipe transition on scroll.
- The process component is tagged horizontal scroll, parallax, and the intro is tagged logo animation.
- None of them is labeled as a route-to-route page transition, so I don't know how the menu navigation animates.
- Exo Ape has said before that they used Nuxt to make route-based page transitions possible, so they've built this pattern repeatedly.

**What I'd guess, as inference**
- The mask wipe on /approach is probably scroll-driven rather than route-driven. A common way to build it is a tall section with a sticky container, a `clip-path` or mask animated by a scrubbed ScrollTrigger, and the next section revealed underneath.
- Route transitions on a Nuxt site like this are normally a leave animation, then the route swap, then an enter animation, with GSAP running in Nuxt's page-transition hooks.

**Next.js**
This is the one area where Next.js is clumsier than Nuxt. The App Router has no built-in leave/enter hooks, because the old page unmounts immediately. People get around it with a library like `next-transition-router`, which was built for GSAP-style transitions, or with a custom wrapper that freezes the outgoing page while it animates out. The experimental View Transitions support is a third route. These options move fast, so I'd check current docs before picking one.

Which transition do you mean: menu navigation between top-level pages, going from the projects grid into a case study, or something on the homepage? Tell me what you actually see happen (what moves, what covers what), and I can work out how to build it.

---

**Sources:**

- [The Creative Pass](https://www.awwwards.com/inspiration/process-component-fluid-glass)
- [The Creative Pass](https://www.awwwards.com/inspiration/intro-animation-fluid-glass)
- [The Creative Pass](https://www.awwwards.com/inspiration/hero-transition-joonas-sandell-portfolio)
- [The Creative Pass](https://www.awwwards.com/inspiration/scroll-transition-levers-labs)
- [The Creative Pass](https://www.awwwards.com/inspiration/scroll-triggered-mask-animation-s-groove)
- [The Creative Pass](https://www.awwwards.com/inspiration/scroll-animation-oakley-crush-ordinary)
- [The Creative Pass](https://www.awwwards.com/inspiration/mask-reveal-page-transition-amaterasu)
- [discourse.webflow.com](https://discourse.webflow.com/t/need-help-to-achieve-a-mask-reveal-from-centre-on-scroll-effect/265082)
- [The Creative Pass](https://www.awwwards.com/inspiration/transition-amici)

## User:

> 10/2/2026 11:39:01

lemme describe their page transitions.
you press project on the meny below, and it like a small card, almost 60% of the size of page smoothly pops out from the below and gently covers the screen.
And it's like it comes from the far ahead to close to the screen in that animation.
How bout that ?

## Assistant:

> 10/2/2026 11:39:27

> Sketching the component code and reveal logic in Next.js.
>
> - Sketching the component code and reveal logic in Next.js.
> - **Done**

That's a recognisable pattern, and the good news for Next.js is that it sidesteps the problem I mentioned earlier. I haven't seen the animation myself, so this is my reconstruction from your description.

**What's probably happening**
1. **A card sits offscreen below the viewport.** It's a fixed, full-size element in the root layout, shrunk to about 60% scale and rounded, so it reads as a small card.
2. **Clicking "Projects" is intercepted.** The link doesn't navigate immediately. It starts a GSAP timeline.
3. **The card rises and grows to cover the screen.** The "far away to close" feel is mostly the scale going from ~0.6 to 1 with a strong ease-in-out. Often the border radius also shrinks to 0 as it lands.
4. **The old page is pushed back.** While the card comes in, the page underneath usually scales down slightly (about 0.94) and dims, like a modal stacking over it. This is likely a big part of the depth.
5. **The route changes while the screen is fully covered.** The new page mounts underneath, scroll resets, and then the card exits or becomes the page.

**Why this works well in Next.js**
The card hides the swap, so the old page doesn't need its own exit animation. The card lives in the root layout and survives navigation, so you don't need freeze-the-old-page hacks or a transition library. A sketch:

```tsx
'use client'
import { createContext, useContext, useLayoutEffect, useRef } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import gsap from 'gsap'

const TransitionCtx = createContext<{ go: (href: string) => void }>({ go: () => {} })
export const useTransition = () => useContext(TransitionCtx)

export function TransitionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const card = useRef<HTMLDivElement>(null)
  const page = useRef<HTMLDivElement>(null)
  const busy = useRef(false)
  const waiting = useRef(false)

  const go = (href: string) => {
    if (busy.current || href === pathname) return
    busy.current = true
    gsap.timeline({
      onComplete: () => { waiting.current = true; router.push(href) },
    })
      .set(card.current, { display: 'block', yPercent: 100, scale: 0.6, borderRadius: 24 })
      .to(card.current, { yPercent: 0, duration: 0.7, ease: 'power3.out' })
      .to(card.current, { scale: 1, borderRadius: 0, duration: 0.6, ease: 'power3.inOut' }, '-=0.25')
      .to(page.current, { scale: 0.94, opacity: 0.6, duration: 0.8, ease: 'power2.inOut' }, 0)
  }

  // runs when the new route has committed
  useLayoutEffect(() => {
    if (!waiting.current) return
    waiting.current = false
    window.scrollTo(0, 0)
    gsap.set(page.current, { scale: 1, opacity: 1 })
    gsap.to(card.current, {
      yPercent: -100, duration: 0.8, ease: 'power3.inOut',
      onComplete: () => { gsap.set(card.current, { display: 'none' }); busy.current = false },
    })
  }, [pathname])

  return (
    <TransitionCtx.Provider value={{ go }}>
      <div ref={page}>{children}</div>
      <div ref={card} style={{ position: 'fixed', inset: 0, display: 'none', zIndex: 100 }} />
    </TransitionCtx.Provider>
  )
}
```

Your menu links then call `go('/projects')` in `onClick` with `preventDefault()`, and you call `router.prefetch` on hover so the new route is ready while the card is rising.

**Tuning notes**
- If the card doesn't feel deep enough, add real perspective: `transformPerspective: 1000` and animate `z` from about -400 to 0 alongside the scale.
- Put your scroll smoother (Lenis) and the provider in the root layout, and stop Lenis while the card is up.
- Use `will-change: transform` on the card, and test in a production build.
- Respect `prefers-reduced-motion` with a plain fade.

What's on the card itself (a flat color, the destination's title, an image), and once it covers the screen, does it slide away or turn into the new page's hero? That decides whether this needs the "identical frame" trick from the case-study handoff.

## User:

> 10/2/2026 11:50:19

how does next-transition-router help here ?

## Assistant:

> 10/2/2026 11:50:38

Let me check its current docs rather than rely on memory.

> Drafting sample code adapting the card animation to the library.
>
> - next-transition-router GitHub
> - Drafting sample code adapting the card animation to the library.
> - **Done**

It replaces the plumbing I wrote by hand in the provider sketch. Everything below comes from its README, and the library is marked as beta.

**What it does**
- It wraps your app in a `TransitionRouter` provider that takes two callbacks, `leave` and `enter`. Each callback receives a `next` function that you call when your animation finishes. The `leave` callback also receives the `from` and `to` routes.
- The sequence is: click, `leave` runs, you call `next()`, the real navigation happens, then `enter` runs. That is the same card-rises, route-swaps, card-leaves flow I built with the `busy` and `waiting` refs and the `pathname` effect.
- It is exclusively for the App Router, version 14 or higher.
- A `useTransitionState` hook exposes which stage you're in, and its docs have a section on cleaning up animations inside the callbacks.

**Your card transition with it**

```tsx
"use client";
import { useRef } from "react";
import { TransitionRouter } from "next-transition-router";
import gsap from "gsap";

export function Providers({ children }: { children: React.ReactNode }) {
  const card = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);

  return (
    <TransitionRouter
      leave={(next) => {
        gsap.timeline({ onComplete: next })
          .set(card.current, { display: "block", yPercent: 100, scale: 0.6, borderRadius: 24 })
          .to(card.current, { yPercent: 0, duration: 0.7, ease: "power3.out" })
          .to(card.current, { scale: 1, borderRadius: 0, duration: 0.6, ease: "power3.inOut" }, "-=0.25")
          .to(page.current, { scale: 0.94, opacity: 0.6, duration: 0.8, ease: "power2.inOut" }, 0);
      }}
      enter={(next) => {
        window.scrollTo(0, 0);
        gsap.set(page.current, { scale: 1, opacity: 1 });
        gsap.to(card.current, {
          yPercent: -100, duration: 0.8, ease: "power3.inOut",
          onComplete: () => { gsap.set(card.current, { display: "none" }); next(); },
        });
      }}
    >
      <div ref={page}>{children}</div>
      <div ref={card} style={{ position: "fixed", inset: 0, display: "none", zIndex: 100 }} />
    </TransitionRouter>
  );
}
```

Menu links then use the library's `Link`, or `useTransitionRouter().push()` for programmatic navigation. The animation values are the same as before, so tune them the same way.

**Caveats from the docs**
- You must use its `Link` instead of `next/link`, in every place where you want the transition to run.
- Browser back and forward navigation does not trigger transitions, and that is intentional. My hand-built version had the same limitation, but the library makes it explicit. If fluid.glass animates back navigation, you'd have to add that yourself.
- The `enter` examples in the docs wrap `next` in `requestAnimationFrame` and `startTransition`. That hints at timing subtleties around when the new route is actually painted, so test with a production build.
- Beta status means the API could shift between versions, so pin the version.

**My take**
For one transition type, my 40-line version and the library are about equal, and the hand-rolled one has no dependency or custom `Link`. Use the library if you expect several transitions (card for menu, something else for case studies) or you'd rather not own the ref-and-effect sequencing. It isn't needed for the case-study scroll handoff, since that has no visual transition to coordinate.

There is also `next-view-transitions`, which uses the browser's View Transitions API. That suits crossfades and shared-element morphs, but a scaled, GSAP-driven card with this much control is easier to do with the approach above.

---

**Sources:**

- [raw.githubusercontent.com](https://raw.githubusercontent.com/ismamz/next-transition-router/main/README.md)
- [github.com](https://github.com/vuejs/router/issues/385)
- [github.com](https://github.com/kentcdodds/the-webs-next-transition/issues/12)
- [next transition router](https://docsearch.algolia.com/mcp/docs/repo/ismamz/next-transition-router)
- [next transition router](https://gh.nn.ci/ismamz/next-transition-router)
- [next view transitions](https://docsearch.algolia.com/mcp/docs/repo/shuding/next-view-transitions)
- [next transition router](https://oosmetrics.com/repo/ismamz/next-transition-router)

## User:

> 10/2/2026 12:17:42

which one is better in your opinion ?

## Assistant:

> 10/2/2026 12:17:49

> Weighing custom routing against a ready-made library solution.
>
> - Weighing custom routing against a ready-made library solution.
> - **Done**

I'd start with next-transition-router.

The animation code is the same either way: your GSAP timelines don't change. What differs is the sequencing, meaning when to start navigating and when the new page is ready for the enter animation. That's the part that causes flicker, double-fires and stuck states when you write it yourself, and the library exists to handle it. At under 8KB, adopting it costs very little.

The hand-rolled version only wins in a few situations:
- You don't want a dependency in a beta state.
- You need to animate back/forward navigation, which the library deliberately skips.
- The library's callbacks end up fighting what you need, for example if you want to hold the card until a slow page has data.

The choice is also easy to undo. Your `leave` and `enter` bodies are the same code as in my hand-rolled provider, so if the library gets in your way you can swap to the manual version in about an hour. Starting with the library and falling back is lower risk than the reverse.

If you adopt it, pin the exact version, since it's beta, and check the `Link` swap is applied everywhere. A single stray `next/link` will silently skip the transition.

I haven't run either version, so build the card transition first and test it in a production build before trusting it. Whichever you choose, that's where any problem will show up.

Powered by Claude Exporter (https://www.ai-chat-exporter.net)
