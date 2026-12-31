'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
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

/** The closest "See more" comes to the project's edge and to its buttons, px. */
const EDGE = 8;

function ProjectFrame({ project }: { project: Project }) {
  const frameRef = useRef<HTMLLIElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  // "See more" appears at the mouse anywhere on the project, text included, follows it, and
  // goes when the mouse leaves (the owner, 2026-12-29). It steps aside for the buttons, which
  // do something else. It only runs with a mouse and motion allowed: with reduced
  // motion the CSS rests the label in the photo's corner, and a touch screen has none.
  useEffect(() => {
    const frame = frameRef.current;
    const label = labelRef.current;
    if (!frame || !label) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (prefersReducedMotion()) return;

    const buttons = frame.querySelector<HTMLElement>('[data-buttons]');
    const xTo = gsap.quickTo(label, 'x', { duration: 0.5, ease: 'power3.out' });
    const yTo = gsap.quickTo(label, 'y', { duration: 0.5, ease: 'power3.out' });
    /** Where the mouse is on the screen, while it is over the project. */
    let mouse: { x: number; y: number } | null = null;

    /** The whole label stays inside the project. */
    const within = (at: number, size: number, label: number) =>
      gsap.utils.clamp(label / 2 + EDGE, Math.max(label / 2 + EDGE, size - label / 2 - EDGE), at);

    /** Centred here (on the screen), it would touch the buttons. */
    const onButtons = (x: number, y: number) => {
      if (!buttons) return false;
      const box = buttons.getBoundingClientRect();
      const w = label.offsetWidth / 2 + EDGE;
      const h = label.offsetHeight / 2 + EDGE;
      return x > box.left - w && x < box.right + w && y > box.top - h && y < box.bottom + h;
    };

    const follow = (mouseX: number, mouseY: number) => {
      const rect = frame.getBoundingClientRect();
      const x = within(mouseX - rect.left, rect.width, label.offsetWidth);
      const y = within(mouseY - rect.top, rect.height, label.offsetHeight);
      if (mouse) {
        xTo(x);
        yTo(y);
      } else {
        // The second value is where the follow starts: at the mouse, not where it was last.
        xTo(x, x);
        yTo(y, y);
      }
      mouse = { x: mouseX, y: mouseY };
      frame.toggleAttribute('data-label', !onButtons(rect.left + x, rect.top + y));
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') follow(event.clientX, event.clientY);
    };

    const onLeave = () => {
      mouse = null;
      frame.removeAttribute('data-label');
    };

    // The page scrolls under a still mouse: the browser tells of it late, if at all.
    const onScroll = () => {
      if (!mouse) return;
      const rect = frame.getBoundingClientRect();
      if (mouse.y < rect.top || mouse.y > rect.bottom) onLeave();
      else follow(mouse.x, mouse.y);
    };

    frame.addEventListener('pointermove', onMove);
    frame.addEventListener('pointerleave', onLeave);
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      frame.removeEventListener('pointermove', onMove);
      frame.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('scroll', onScroll);
      onLeave();
      gsap.killTweensOf(label);
      label.style.transform = '';
    };
  }, []);

  return (
    <li ref={frameRef} className={styles.frame}>
      {/* The photo at the left, the text column at its right: the title at the top with the
          description and the areas of expertise under it, the buttons at the bottom, both ends
          a little inside the photo's edges. The text comes first in the markup, and the grid
          puts the photo first. */}
      <div className={styles.body}>
        <Reveal className={styles.aside}>
          <div className={styles.header}>
            <h3 className={`${styles.title} trim`} data-reveal="">
              {project.title}
            </h3>
            <p className={`${styles.tagline} trim sans`} data-reveal="">
              {project.tagline}
            </p>
          </div>

          {/* Tags in the project's own colour. They move as one: a tag is not split. */}
          <ul
            className={styles.expertise}
            style={project.preview && ({ '--tag': project.preview.tone } as CSSProperties)}
            aria-label="Areas of expertise"
            data-reveal-item=""
          >
            {project.expertise.map((area) => (
              <li key={area}>{area}</li>
            ))}
          </ul>

          {/* Not split: they are links, and splitting rewrites the text. The holder
              sits above the cover link so the buttons stay clickable. */}
          <RevealItem className={styles.actions}>
            <div className={styles.buttons} data-buttons="">
              <TransitionLink
                href={`/work/${project.slug}`}
                className={`${pill.pill} ${pill.small}`}
                aria-label={`Case study: ${project.title}`}
                settle
              >
                Case study
                <span className={styles.reach} aria-hidden="true" />
              </TransitionLink>
              {/* Not on a card (phones, upright tablets): there it is in the case study. */}
              {project.liveUrl && (
                <span className={styles.live}>
                  <LiveSiteLink href={project.liveUrl} name={project.title} />
                </span>
              )}
            </div>
          </RevealItem>
        </Reveal>

        <Picture className={styles.photo} data-photo="">
          <ProjectPreview
            project={project}
            sizes="(max-width: 699px) 100vw, (max-width: 768px) 50vw, 67vw"
          />
        </Picture>
      </div>

      <span ref={labelRef} className={styles.label} aria-hidden="true">
        See more
      </span>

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
