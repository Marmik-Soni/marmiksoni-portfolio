'use client';

import { useEffect, useRef } from 'react';
import { LiveSiteLink } from '@/components/Chip/LiveSiteLink';
import { Picture } from '@/components/Picture/Picture';
import { TransitionLink } from '@/components/PageTransition/PageTransition';
import { PillLink } from '@/components/PillButton/PillLink';
import pill from '@/components/PillButton/pill.module.css';
import { ProjectPreview } from '@/components/ProjectPreview/ProjectPreview';
import { Reveal, RevealItem } from '@/components/Reveal/Reveal';
import { featured, type Project } from '@/content/projects';
import { gsap } from '@/lib/gsap';
import { prefersReducedMotion } from '@/lib/motion';
import styles from './Work.module.css';

/** The closest "See more" comes to the photo's edge, px. */
const EDGE = 12;

function ProjectFrame({ project }: { project: Project }) {
  const frameRef = useRef<HTMLLIElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  // "See more" appears at the mouse the first time it enters the photo, follows it, and
  // stays where it was left when the mouse goes out (the owner, 2026-12-29: "keep it
  // there"). Coming back, it glides over from there. It only runs with a real pointer
  // and motion allowed; otherwise the CSS shows the label in the
  // photo's corner all the time.
  useEffect(() => {
    const frame = frameRef.current;
    const label = labelRef.current;
    if (!frame || !label) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (prefersReducedMotion()) return;

    const photo = frame.querySelector<HTMLElement>('[data-photo]');
    if (!photo) return;

    const xTo = gsap.quickTo(label, 'x', { duration: 0.5, ease: 'power3.out' });
    const yTo = gsap.quickTo(label, 'y', { duration: 0.5, ease: 'power3.out' });
    /** Where the label is going, in the photo. Null until the mouse has been there. */
    let place: { x: number; y: number } | null = null;

    /** The whole label stays inside the photo, which would cut it at its edge. */
    const within = (at: number, size: number, label: number) =>
      gsap.utils.clamp(label / 2 + EDGE, Math.max(label / 2 + EDGE, size - label / 2 - EDGE), at);
    const fit = (x: number, y: number) => ({
      x: within(x, photo.offsetWidth, label.offsetWidth),
      y: within(y, photo.offsetHeight, label.offsetHeight),
    });

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const rect = photo.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;

      const first = !place;
      place = fit(x, y);
      if (first) {
        // The second value is where the follow starts: at the mouse, not in the corner.
        xTo(place.x, place.x);
        yTo(place.y, place.y);
        frame.setAttribute('data-label', '');
      } else {
        xTo(place.x);
        yTo(place.y);
      }
    };

    const onResize = () => {
      if (!place) return;
      place = fit(place.x, place.y);
      xTo(place.x);
      yTo(place.y);
    };

    frame.addEventListener('pointermove', onMove);
    window.addEventListener('resize', onResize);

    return () => {
      frame.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', onResize);
      frame.removeAttribute('data-label');
      gsap.killTweensOf(label);
      label.style.transform = '';
    };
  }, []);

  return (
    <li ref={frameRef} className={styles.frame}>
      {/* The photo at the left, the text column at its right: the title at the top,
          with the description right under it, the areas of expertise and the buttons at
          the bottom, both ends a little inside the photo's edges. The text comes first in the markup (title,
          then the rest, then the picture), and the grid puts the photo first. */}
      <div className={styles.body}>
        <div className={styles.aside}>
          <Reveal className={styles.header}>
            <h3 className={`${styles.title} trim`} data-reveal="">
              {project.title}
            </h3>
            <p className={`${styles.tagline} trim sans`} data-reveal="">
              {project.tagline}
            </p>
          </Reveal>

          <Reveal className={styles.details}>
            <ul className={styles.expertise} aria-label="Areas of expertise">
              {project.expertise.map((area) => (
                <li key={area} className="trim sans" data-reveal="">
                  {area}
                </li>
              ))}
            </ul>
            {/* Not split: they are links, and splitting rewrites the text. The holder
                sits above the cover link so the buttons stay clickable. */}
            <RevealItem className={styles.actions}>
              <div className={styles.buttons}>
                <TransitionLink
                  href={`/work/${project.slug}`}
                  className={`${pill.pill} ${pill.small}`}
                  aria-label={`Case study: ${project.title}`}
                  settle
                >
                  Case study
                </TransitionLink>
                {project.liveUrl && <LiveSiteLink href={project.liveUrl} name={project.title} />}
              </div>
            </RevealItem>
          </Reveal>
        </div>

        <Picture className={styles.photo} data-photo="">
          <ProjectPreview project={project} sizes="(max-width: 768px) 100vw, 67vw" />
          <span ref={labelRef} className={styles.label} aria-hidden="true">
            See more
          </span>
        </Picture>
      </div>

      {/* Clicking anywhere on the frame opens the case study, for the mouse. It
          repeats the "Case study" button, so it is left out of the tab order and
          hidden from screen readers (the button is the one real link). It is not
          inside the revealed text: that text is rewritten while it animates. */}
      <TransitionLink
        href={`/work/${project.slug}`}
        className={styles.cover}
        tabIndex={-1}
        aria-hidden="true"
      />
    </li>
  );
}

export function Work() {
  return (
    <section id="work" className={styles.work} aria-labelledby="work-heading">
      <h2 id="work-heading" className="sr-only">
        Selected work
      </h2>
      <ul className={styles.list}>
        {featured.map((project) => (
          <ProjectFrame key={project.slug} project={project} />
        ))}
      </ul>
      {/* Magnetic and not revealed, like the footer's button. */}
      <div className={styles.all}>
        <PillLink href="/work">All work</PillLink>
      </div>
    </section>
  );
}
