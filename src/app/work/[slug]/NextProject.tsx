import type { CSSProperties } from 'react';
import Image from 'next/image';
import { Laptop } from '@/components/Laptop/Laptop';
import { TransitionLink } from '@/components/PageTransition/PageTransition';
import { Picture } from '@/components/Picture/Picture';
import { PillLink } from '@/components/PillButton/PillLink';
import { ProjectPreview } from '@/components/ProjectPreview/ProjectPreview';
import { Reveal } from '@/components/Reveal/Reveal';
import type { Project, ProjectImage } from '@/content/projects';
import styles from './NextProject.module.css';

/** The project's site as it looks on a laptop, or its photo when it has no such screen. */
function homeScreen(project: Project): ProjectImage {
  for (const scene of project.chapters.flatMap((chapter) => chapter.scenes ?? [])) {
    if (scene.show === 'laptop') return scene;
  }
  return project.image;
}

interface NextProjectProps {
  project: Project;
  /**
   * How the page hands over to the next project. Both end cut off by the bottom of the page,
   * so there is visibly more of it to open:
   * - "peek": the next project's colour, with its site coming up on a laptop.
   * - "opening": the top of the next page as it is, title, facts and picture in their places.
   */
  look: 'peek' | 'opening';
}

/** The end of a case study: the whole section opens the next one. */
export function NextProject({ project, look }: NextProjectProps) {
  const peek = look === 'peek';
  const tone = peek ? project.tone : undefined;

  return (
    <section
      className={`${styles.next} ${peek ? styles.peek : styles.opening}`}
      style={tone ? ({ '--tone': tone } as CSSProperties) : undefined}
      data-tone={tone ? '' : undefined}
      aria-label="Next project"
    >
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
            {peek ? (
              <Laptop>
                <Image
                  src={homeScreen(project).src}
                  alt=""
                  fill
                  placeholder="blur"
                  sizes="(max-width: 768px) 100vw, 70vw"
                />
              </Laptop>
            ) : (
              <div className={styles.cover}>
                <ProjectPreview project={project} sizes="(max-width: 560px) 100vw, 90vw" />
              </div>
            )}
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
