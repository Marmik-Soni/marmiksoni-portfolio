'use client';

import { useEffect, useRef } from 'react';
import { ArrowIcon } from '@/components/Chip/ArrowIcon';
import chip from '@/components/Chip/chip.module.css';
import { Picture } from '@/components/Picture/Picture';
import { TransitionLink } from '@/components/PageTransition/PageTransition';
import { PillLink } from '@/components/PillButton/PillLink';
import pill from '@/components/PillButton/pill.module.css';
import { ProjectPreview } from '@/components/ProjectPreview/ProjectPreview';
import { Reveal, RevealItem } from '@/components/Reveal/Reveal';
import { featured, type Project } from '@/content/projects';
import { gsap } from '@/lib/gsap';
import { prefersReducedMotion } from '@/lib/motion';
import { tapIn } from '@/lib/tap';
import styles from './Work.module.css';

function ProjectFrame({ project }: { project: Project }) {
  const frameRef = useRef<HTMLLIElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  // "See more" follows the mouse while it is over the photo. It only runs with
  // a real pointer and motion allowed; otherwise the CSS shows the label in the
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
    let inside = false;

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      const rect = photo.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const nowInside = x >= 0 && y >= 0 && x <= rect.width && y <= rect.height;

      // On the way in, start at the pointer instead of flying over from the corner.
      if (nowInside && !inside) gsap.set(label, { x, y });
      if (nowInside) {
        xTo(x);
        yTo(y);
      }
      if (nowInside !== inside) {
        inside = nowInside;
        frame.toggleAttribute('data-photo-hover', nowInside);
      }
    };

    const onLeave = () => {
      inside = false;
      frame.removeAttribute('data-photo-hover');
    };

    frame.addEventListener('pointermove', onMove);
    frame.addEventListener('pointerleave', onLeave);

    return () => {
      frame.removeEventListener('pointermove', onMove);
      frame.removeEventListener('pointerleave', onLeave);
      frame.removeAttribute('data-photo-hover');
      gsap.killTweensOf(label);
      label.style.transform = '';
    };
  }, []);

  return (
    <li ref={frameRef} className={styles.frame}>
      {/* The photo at the left, the text column at its right: the title at the top,
          level with the photo's top edge, the description and buttons at the bottom,
          level with its bottom edge. The text comes first in the markup (title,
          then the rest, then the picture), and the grid puts the photo first. */}
      <div className={styles.body}>
        <div className={styles.aside}>
          <Reveal className={styles.header}>
            <h3 className={`${styles.title} trim`} data-reveal="">
              {project.title}
            </h3>
          </Reveal>

          <Reveal className={styles.details}>
            <p className={`${styles.tagline} trim sans`} data-reveal="">
              {project.tagline}
            </p>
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
                {project.liveUrl && (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={chip.chip}
                    onClick={tapIn}
                  >
                    <span>Live site</span>
                    <ArrowIcon />
                    <span className="sr-only"> ({project.title}, opens in a new tab)</span>
                  </a>
                )}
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
