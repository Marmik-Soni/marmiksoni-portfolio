'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { Picture } from '@/components/Picture/Picture';
import { TransitionLink } from '@/components/PageTransition/PageTransition';
import pill from '@/components/PillButton/pill.module.css';
import { ProjectPreview } from '@/components/ProjectPreview/ProjectPreview';
import { Reveal } from '@/components/Reveal/Reveal';
import { projects, type Project } from '@/content/projects';
import { ScrollTrigger } from '@/lib/gsap';
import { prefersReducedMotion, VIEW_SWITCH } from '@/lib/motion';
import { tapIn } from '@/lib/tap';
import { glidePictures, seenAt } from './glidePictures';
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
    <Reveal as="li" className={styles.item} data-index={index} data-reveal-pack="">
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
  // what is playing. A click during a swap takes over from wherever everything is.
  const wanted = useRef<View | null>(null);
  const glides = useRef<Animation[]>([]);
  const fades = useRef<Animation[]>([]);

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
   * List to cards and back, in three beats (see "Layout switch" in docs/TEXT_REVEAL.md): the
   * text fades out where it is; the layout changes at once, and every picture glides from its
   * old place to its new one, one after another (`glidePictures`); each row's text fades in as
   * its picture lands. The last click wins, at any moment.
   */
  const switchView = async (next: View) => {
    const root = rootRef.current;
    if (!root || next === (wanted.current ?? view)) return;

    // No animation for reduced motion.
    if (prefersReducedMotion()) {
      setChosen(next);
      return;
    }

    wanted.current = next;
    const texts = [...root.querySelectorAll<HTMLElement>('[data-fade], [data-thumb] p')];
    const pictures = [...root.querySelectorAll<HTMLElement>('[data-thumb]')];

    /** Replaces the fades that are running, and resolves once these are over: true, or false
     *  if other ones have taken their place. */
    const fade = async (play: (text: HTMLElement) => Animation) => {
      const before = fades.current;
      const mine = texts.map(play);
      fades.current = mine;
      before.forEach((animation) => animation.cancel());
      await Promise.all(mine.map((animation) => animation.finished)).catch(() => {});
      return fades.current === mine && root.isConnected;
    };
    const strengths = new Map(texts.map((text) => [text, getComputedStyle(text).opacity]));
    const ms = (seconds: number) => seconds * 1000;

    if (next === view) {
      // Changed their mind before anything moved: the text only has to come back.
      const back = await fade((text) =>
        text.animate([{ opacity: strengths.get(text), offset: 0 }], ms(VIEW_SWITCH.out))
      );
      if (back) wanted.current = null;
      return;
    }

    const gone = await fade((text) =>
      text.animate([{ opacity: strengths.get(text) }, { opacity: 0 }], {
        duration: ms(VIEW_SWITCH.out),
        easing: 'ease-out',
        fill: 'forwards',
      })
    );
    if (!gone) return;

    const seen = pictures.map(seenAt);
    glides.current.forEach((animation) => animation.cancel());
    flushSync(() => setChosen(next));
    // Rows that had not been scrolled to yet may be on screen now: they are simply there.
    ScrollTrigger.getAll().forEach((trigger) => {
      if (!trigger.trigger || !root.contains(trigger.trigger)) return;
      trigger.animation?.progress(1);
      trigger.kill();
    });
    glides.current = glidePictures(pictures, seen);

    const settled = await fade((text) => {
      const row = Number(text.closest<HTMLElement>('[data-index]')?.dataset.index ?? 0);
      return text.animate([{ opacity: 0, offset: 0 }], {
        duration: ms(VIEW_SWITCH.in),
        delay: ms(VIEW_SWITCH.inDelay + Math.min(row, 5) * VIEW_SWITCH.stagger),
        easing: 'ease-out',
        // Nothing is left on the text at rest.
        fill: 'backwards',
      });
    });
    if (!settled) return;
    wanted.current = null;
    // The page's height has changed.
    ScrollTrigger.refresh();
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
            onClick={() => void switchView('list')}
          >
            <ListIcon />
          </button>
          <button
            type="button"
            className={`${pill.plain} ${styles.view}`}
            aria-label="Grid"
            aria-pressed={view === 'grid'}
            onClick={() => void switchView('grid')}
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
            data-tap=""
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
