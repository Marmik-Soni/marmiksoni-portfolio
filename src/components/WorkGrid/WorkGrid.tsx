'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Picture } from '@/components/Picture/Picture';
import { TransitionLink } from '@/components/PageTransition/PageTransition';
import pill from '@/components/PillButton/pill.module.css';
import { Reveal } from '@/components/Reveal/Reveal';
import { projects, type Project } from '@/content/projects';
import { ScrollTrigger } from '@/lib/gsap';
import styles from './WorkGrid.module.css';

/** How many projects show at first, and how many each "Show more" adds. */
const PAGE_SIZE = 6;

function Card({ project, index }: { project: Project; index: number }) {
  return (
    <li className={styles.item} data-project="" data-index={index}>
      {/* One link around the picture and the text, so the whole card is a single
          target and a single stop in the tab order. The revealed text is inside
          the link, never the other way round: splitting rewrites what it holds. */}
      <TransitionLink href={`/work/${project.slug}`} label={project.title} className={styles.card}>
        <Picture className={styles.photo}>
          <Image
            src={project.image.src}
            alt={project.image.alt}
            fill
            placeholder="blur"
            sizes="(max-width: 768px) 100vw, (max-width: 1023px) 50vw, 33vw"
          />
        </Picture>
        <Reveal className={styles.caption}>
          <p className={`${styles.name} trim`} data-reveal="">
            <span className="project-underline">{project.title}</span>
            <span className={styles.year}> ({project.year})</span>
          </p>
        </Reveal>
      </TransitionLink>
    </li>
  );
}

export function WorkGrid() {
  const [shown, setShown] = useState(PAGE_SIZE);
  const listRef = useRef<HTMLUListElement>(null);
  // The index of the first card a click on "Show more" added, to move focus to it.
  const focusIndex = useRef<number | null>(null);

  useEffect(() => {
    const index = focusIndex.current;
    if (index === null) return;
    focusIndex.current = null;

    // Keyboard users land on the first new card instead of back at the top.
    // preventScroll: the page is already where the click left it.
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${index}"] a`)
      ?.focus({ preventScroll: true });

    // The page got taller, so every scroll trigger below the grid has moved.
    ScrollTrigger.refresh();
  }, [shown]);

  const visible = projects.slice(0, shown);
  const more = shown < projects.length;

  return (
    <>
      <ul ref={listRef} className={styles.grid}>
        {visible.map((project, index) => (
          <Card key={project.slug} project={project} index={index} />
        ))}
      </ul>

      {more && (
        <div className={styles.more}>
          <button
            type="button"
            className={pill.pill}
            onClick={() => {
              focusIndex.current = shown;
              setShown((count) => Math.min(count + PAGE_SIZE, projects.length));
            }}
          >
            Show more
          </button>
        </div>
      )}

      <p className="sr-only" role="status">
        Showing {visible.length} of {projects.length} projects
      </p>
    </>
  );
}
