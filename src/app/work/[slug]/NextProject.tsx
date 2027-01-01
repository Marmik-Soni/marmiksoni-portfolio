import { TransitionLink } from '@/components/PageTransition/PageTransition';
import { Picture } from '@/components/Picture/Picture';
import { ProjectPreview } from '@/components/ProjectPreview/ProjectPreview';
import { Reveal, RevealItem } from '@/components/Reveal/Reveal';
import type { Project } from '@/content/projects';
import styles from './NextProject.module.css';

/**
 * The end of a case study: short, quiet and centred, so it reads as an ending. The next
 * project's name is the thing to click (all of the section is the same link), with a glimpse
 * of its picture coming up from behind the end of the page.
 */
export function NextProject({ project }: { project: Project }) {
  return (
    <section className={styles.next} aria-label="Next project" data-reveal-pack="">
      <Reveal className={styles.header}>
        <p className={`${styles.label} trim sans`} data-reveal="">
          Next project
        </p>
        <div className={styles.name}>
          <h2 className={`${styles.title} trim`} data-reveal="">
            {project.title}
          </h2>
        </div>
        <RevealItem className={styles.all}>
          <TransitionLink href="/work" className={styles.allLink}>
            See all work
          </TransitionLink>
        </RevealItem>
      </Reveal>

      {/* The window the picture comes up through; the page's end is its lower edge. */}
      <div className={styles.window}>
        <Picture className={styles.picture}>
          <div className={styles.lift}>
            <ProjectPreview project={project} sizes="(max-width: 768px) 60vw, 30vw" />
          </div>
        </Picture>
      </div>

      <TransitionLink
        href={`/work/${project.slug}`}
        className={styles.link}
        aria-label={`Next project: ${project.title}`}
      />
    </section>
  );
}
