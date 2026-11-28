# Project Transition Plan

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

---

Fair point on Barba.js. It manipulates the DOM directly, which fights React's reconciliation and the Next.js router. Let me look at how fluid.glass is actually built. The homepage tells me the CMS is Storyblok and the agency is Exo Ape, which matters later. Now a case study page, to see what sits at the bottom. That confirms the pattern. One more check, in case Exo Ape has written about how they built the site. Exo Ape's own site used Nuxt, which is a useful data point. The Awwwards page has a "Technologies & Tools" section the snippet cut off, so I'll check whether it lists the stack for this one. Option 1 is confirmed, and I found a few things you can build from.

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

---

## Next.js Specifics: Seamless vs. Glitchy Execution

Yes, it works in Next.js. Nothing in it depends on Vue or Nuxt: it uses a normal route change, a scroll trigger, and an identical frame on both sides. I haven't run my exact code, so treat it as a sketch, and a few Next.js-specific things decide whether it feels seamless or glitchy.

1. **The new page must be ready before you navigate.** In the App Router, the old page stays on screen until the new route's data arrives, which is what you want. But if that route segment has a `loading.tsx`, users will see the fallback and the illusion breaks. Skip `loading.tsx` for project routes. Also, prefetching of dynamic routes is only partial unless the pages are static, so use `generateStaticParams` for your projects. Both only behave properly in a production build.

2. **React may reuse your component instead of remounting it.** Moving from `/projects/a` to `/projects/b` can keep the same component instance alive, because it's the same `[slug]` route. Then your scroll-reset effect with `[]` won't rerun, and the `fired` ref stays `true`, so the next handoff never triggers. Fix it by keying on the slug, either `key={slug}` on the page content or `[slug]` in the effect's dependency array.

3. **ScrollTrigger needs a refresh after the swap.** The new page has a different height, so call `ScrollTrigger.refresh()` after it mounts. If you use Lenis, also reset it with `lenis.scrollTo(0, { immediate: true, force: true })`, not just `window.scrollTo`.

Even with all three right, expect an hour or two of tuning to get the swap pixel-perfect, usually around image decode timing and the hero's exact dimensions. That tuning is normal for this effect, and it isn't a sign Next.js can't do it.
