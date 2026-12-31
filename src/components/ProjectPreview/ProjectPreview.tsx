import type { CSSProperties } from 'react';
import Image from 'next/image';
import type { Project } from '@/content/projects';
import styles from './ProjectPreview.module.css';

interface ProjectPreviewProps {
  project: Project;
  /** next/image `sizes`, for the photo (the pastel panel needs none). */
  sizes: string;
  priority?: boolean;
  /** Leaves out the role and the year, where the text beside it says them (the home page). */
  bare?: boolean;
}

/**
 * What fills a project's picture frame: a pastel panel with a faint brand name in
 * the middle when it has a `preview` (see content/projects.ts), the photo when it
 * does not.
 * Put it inside a `Picture`, which supplies the clipped, positioned box.
 */
export function ProjectPreview({ project, sizes, priority, bare }: ProjectPreviewProps) {
  const { preview } = project;

  if (preview) {
    return (
      // The project's real title is in the heading or caption next to it, and
      // the brand name is only decoration, so screen readers skip the panel.
      <div
        className={styles.tone}
        style={{ '--tone': preview.tone } as CSSProperties}
        aria-hidden="true"
      >
        <div className={styles.inner}>
          {!bare && (
            <p className={styles.meta}>
              <span>{project.role}</span>
              <span>{project.year}</span>
            </p>
          )}
          <p className={styles.name}>{preview.brand}</p>
        </div>
      </div>
    );
  }

  return (
    <Image
      src={project.image.src}
      alt={project.image.alt}
      fill
      priority={priority}
      placeholder="blur"
      sizes={sizes}
    />
  );
}
