'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { Picture } from '@/components/Picture/Picture';
import { TransitionLink } from '@/components/PageTransition/PageTransition';
import pill from '@/components/PillButton/pill.module.css';
import { ProjectPreview } from '@/components/ProjectPreview/ProjectPreview';
import { Reveal } from '@/components/Reveal/Reveal';
import { projects, type Project } from '@/content/projects';
import { Flip } from '@/lib/flip';
import { gsap, ScrollTrigger } from '@/lib/gsap';
import { prefersReducedMotion, VIEW_SWITCH } from '@/lib/motion';
import { tapIn } from '@/lib/tap';
import styles from './WorkIndex.module.css';

/** How many projects show at first, and how many each "Show more" adds. */
const PAGE_SIZE = 6;

type View = 'list' | 'grid';

/**
 * From 1024px the list opens first and below it the cards do, as on the reference
 * (which has no switch on a phone). Both are one tap away on every screen.
 */
const DESKTOP_QUERY = '(min-width: 1024px)';

function subscribeDesktop(onChange: () => void) {
  const query = window.matchMedia(DESKTOP_QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}

function Row({ project, index }: { project: Project; index: number }) {
  return (
    // The reveal's root is the row itself, so each project's text comes in as it
    // scrolls into view. Everything marked data-fade is what the switch between
    // list and cards fades out and back in (see switchView below).
    <Reveal as="li" className={styles.item} data-index={index}>
      <span className={styles.rule} data-fade="" aria-hidden="true" />
      {/* One link around the whole row, so it is a single target and a single stop
          in the tab order. The revealed text is inside the link, never the other
          way round: splitting rewrites what it holds. */}
      <TransitionLink href={`/work/${project.slug}`} className={styles.row}>
        <div className={styles.thumb} data-thumb="">
          <Picture className={styles.photo}>
            <ProjectPreview
              project={project}
              sizes="(max-width: 768px) 100vw, (max-width: 1023px) 50vw, 40vw"
            />
          </Picture>
        </div>
        <span className={`${styles.name} trim`} data-reveal="" data-fade="">
          {project.title}
        </span>
        <span className={`${styles.place} trim sans`} data-reveal="" data-fade="">
          {project.location}
        </span>
        <span className={`${styles.role} trim sans`} data-reveal="" data-fade="">
          {project.role}
        </span>
        <span className={`${styles.year} trim sans`} data-reveal="" data-fade="">
          {project.year}
        </span>
      </TransitionLink>
    </Reveal>
  );
}

function ListIcon() {
  return (
    <svg viewBox="0 0 20 20" className={styles.icon} aria-hidden="true">
      <path d="M3 4.5h14M3 8.5h14M3 12.5h14M3 16.5h14" />
    </svg>
  );
}

function GridIcon() {
  return (
    <svg viewBox="0 0 20 20" className={styles.icon} aria-hidden="true">
      <rect x="3.25" y="3.25" width="5.5" height="5.5" rx="1" />
      <rect x="11.25" y="3.25" width="5.5" height="5.5" rx="1" />
      <rect x="3.25" y="11.25" width="5.5" height="5.5" rx="1" />
      <rect x="11.25" y="11.25" width="5.5" height="5.5" rx="1" />
    </svg>
  );
}

export function WorkIndex() {
  // What the visitor chose; null until they do. While null, the CSS picks the
  // layout for the screen (data-view="auto"), so the first paint is right on every
  // screen with no jump after hydration.
  const [chosen, setChosen] = useState<View | null>(null);
  // Only for which button is pressed: the server cannot know the screen, so it
  // says desktop and the browser corrects it as soon as it hydrates.
  const desktop = useSyncExternalStore(
    subscribeDesktop,
    () => window.matchMedia(DESKTOP_QUERY).matches,
    () => true
  );
  const view: View = chosen ?? (desktop ? 'list' : 'grid');
  const [shown, setShown] = useState(PAGE_SIZE);
  const rootRef = useRef<HTMLDivElement>(null);
  // The index of the first row a click on "Show more" added, to move focus to it.
  const focusIndex = useRef<number | null>(null);
  // While the list and the cards swap places: the layout the visitor asked for last, and
  // the fade that is running. A click during a swap stops it there and turns to the new one.
  const wanted = useRef<View | null>(null);
  const fade = useRef<gsap.core.Tween | null>(null);

  const visible = projects.slice(0, shown);
  const more = shown < projects.length;

  // What the effect last ran for: it must do nothing on first render (nothing has
  // moved yet, and refreshing then races the reveals still being set up).
  const last = useRef(shown);

  useEffect(() => {
    const changed = last.current !== shown;
    last.current = shown;
    if (!changed) return;

    const index = focusIndex.current;
    if (index !== null) {
      focusIndex.current = null;
      // Keyboard users land on the first new row instead of back at the top.
      // preventScroll: the page is already where the click left it.
      rootRef.current
        ?.querySelector<HTMLElement>(`[data-index="${index}"] a`)
        ?.focus({ preventScroll: true });
    }

    // The page got taller, so every scroll trigger below has moved.
    ScrollTrigger.refresh();
  }, [shown]);

  /**
   * List to cards and back, in three beats (studied from a reference recording,
   * see docs/TEXT_REVEAL.md): the text fades out where it is; every picture then
   * glides and resizes from its old place to its new one, one after another, as
   * the layout changes underneath it (GSAP Flip); the new text fades in as they
   * settle. The layout switch itself is one React update in the middle.
   *
   * The last click wins, at any moment: a new one takes over from wherever the text and
   * the pictures are (Flip.getState reads the pictures in flight).
   */
  const switchView = (next: View) => {
    const root = rootRef.current;
    if (!root || next === (wanted.current ?? view)) return;

    // No animation for reduced motion.
    if (prefersReducedMotion()) {
      setChosen(next);
      return;
    }

    wanted.current = next;
    fade.current?.kill();
    const fades = () => gsap.utils.toArray<HTMLElement>('[data-fade], [data-thumb] p', root);
    const thumbs = gsap.utils.toArray<HTMLElement>('[data-thumb]', root);

    const settled = () => {
      wanted.current = null;
      fade.current = null;
      ScrollTrigger.refresh();
    };

    // Changed their mind before anything moved: the text only has to come back.
    if (next === view) {
      fade.current = gsap.to(fades(), {
        opacity: 1,
        duration: VIEW_SWITCH.out,
        ease: 'power1.out',
        clearProps: 'opacity',
        onComplete: settled,
      });
      return;
    }

    fade.current = gsap.to(fades(), {
      opacity: 0,
      duration: VIEW_SWITCH.out,
      ease: 'power1.out',
      onComplete: () => {
        const state = Flip.getState(thumbs);
        flushSync(() => setChosen(next));

        // scale: false animates width and height (not a stretch), so a picture
        // re-crops as it changes shape instead of distorting.
        Flip.from(state, {
          duration: VIEW_SWITCH.move,
          ease: VIEW_SWITCH.ease,
          stagger: VIEW_SWITCH.stagger,
          scale: false,
        });

        fade.current = gsap.fromTo(
          fades(),
          { opacity: 0 },
          {
            opacity: 1,
            duration: VIEW_SWITCH.in,
            ease: 'power1.out',
            delay: VIEW_SWITCH.inDelay,
            stagger: VIEW_SWITCH.inStagger,
            // AGENTS.md §2: nothing left inline once everything is at rest.
            clearProps: 'opacity',
            onComplete: settled,
          }
        );
      },
    });
  };

  return (
    <div ref={rootRef} className={styles.root}>
      {/* The layout switch, on the right. Hidden on phones and tablets, which
          always show the cards. */}
      <div className={styles.bar}>
        <div className={styles.views} role="group" aria-label="Layout">
          <button
            type="button"
            className={`${pill.plain} ${styles.view}`}
            aria-label="List"
            aria-pressed={view === 'list'}
            onClick={() => switchView('list')}
          >
            <ListIcon />
          </button>
          <button
            type="button"
            className={`${pill.plain} ${styles.view}`}
            aria-label="Grid"
            aria-pressed={view === 'grid'}
            onClick={() => switchView('grid')}
          >
            <GridIcon />
          </button>
        </div>
      </div>

      <div className={styles.index} data-view={chosen ?? 'auto'}>
        <div className={styles.head} aria-hidden="true" data-fade="">
          <span className="trim sans">Project</span>
          <span className="trim sans">Location</span>
          <span className="trim sans">Role</span>
          <span className="trim sans">Year</span>
        </div>

        <ul className={styles.list}>
          {visible.map((project, index) => (
            <Row key={project.slug} project={project} index={index} />
          ))}
        </ul>
      </div>

      {more && (
        <div className={styles.more}>
          <button
            type="button"
            className={pill.pill}
            onClick={(event) => {
              tapIn(event);
              focusIndex.current = shown;
              setShown((total) => Math.min(total + PAGE_SIZE, projects.length));
            }}
          >
            Show more
          </button>
        </div>
      )}

      <p className="sr-only" role="status">
        Showing {visible.length} of {projects.length} projects
      </p>
    </div>
  );
}
