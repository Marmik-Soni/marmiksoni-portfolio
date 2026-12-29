import { TransitionLink } from '@/components/PageTransition/PageTransition';
import { Picture } from '@/components/Picture/Picture';
import { PillLink } from '@/components/PillButton/PillLink';
import { ProjectPreview } from '@/components/ProjectPreview/ProjectPreview';
import { Reveal } from '@/components/Reveal/Reveal';
import type { Project } from '@/content/projects';
import styles from './NextProject.module.css';

/**
 * The end of a case study: the top of the next one as it is, its title and picture in the
 * places they have on their own page, cut off by the end of this one. The whole section opens
 * it. The owner's pick of two (2026-12-29).
 */
export function NextProject({ project }: { project: Project }) {
  return (
    <section className={styles.next} aria-label="Next project">
      <Reveal className={styles.header}>
        <p className={`${styles.label} trim sans`} data-reveal="">
          Next project
        </p>
        <h2 className={`${styles.title} trim`} data-reveal="">
          {project.title}
        </h2>
        <p className={`${styles.facts} trim sans`} data-reveal="">
          {project.role}, {project.year}
        </p>
      </Reveal>

      {/* The window the picture comes up through; the page's end is its lower edge. */}
      <div className={styles.window}>
        <Picture className={styles.picture}>
          <div className={styles.lift}>
            <div className={styles.cover}>
              <ProjectPreview project={project} sizes="(max-width: 560px) 100vw, 90vw" />
            </div>
          </div>
        </Picture>
      </div>

      <TransitionLink
        href={`/work/${project.slug}`}
        className={styles.link}
        aria-label={`Next project: ${project.title}`}
      />

      {/* Above the link that covers the section, so it stays its own button. */}
      <div className={styles.all}>
        <PillLink href="/work">All work</PillLink>
      </div>
    </section>
  );
}
