import { TransitionLink } from '@/components/PageTransition/PageTransition';
import type { Project } from '@/content/projects';
import { useMagnetic } from '@/hooks/useMagnetic';
import { MAGNET } from '@/lib/motion';
import styles from './CaseStudyLink.module.css';

const arrow = (
  <svg viewBox="0 0 16 16" focusable="false">
    <path
      d="M4 12 12 4M5.5 4H12v6.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * "Case study" on a project of the home page: plain words and an arrow, not a pill (the owner,
 * 2026-12-31). A hover, a tap or the keyboard's focus sends the arrow out of the corner it
 * points to while a new one comes in from the opposite one, and it leans gently to the mouse.
 */
export function CaseStudyLink({ project }: { project: Project }) {
  const ref = useMagnetic(MAGNET.gentle);

  return (
    <TransitionLink
      ref={ref}
      href={`/work/${project.slug}`}
      className={styles.go}
      aria-label={`Case study: ${project.title}`}
      data-button=""
      settle
    >
      <span>Case study</span>
      <span className={styles.slot} aria-hidden="true">
        {arrow}
        {arrow}
      </span>
    </TransitionLink>
  );
}
