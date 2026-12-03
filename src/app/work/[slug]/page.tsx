import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { Picture } from '@/components/Picture/Picture';
import { Footer } from '@/components/Footer/Footer';
import { LiveButton } from '@/components/LiveButton/LiveButton';
import { TransitionLink } from '@/components/PageTransition/PageTransition';
import pill from '@/components/PillButton/pill.module.css';
import { Reveal, RevealItem } from '@/components/Reveal/Reveal';
import { getNextProject, getProject, projects } from '@/content/projects';
import styles from './case.module.css';

type Params = { slug: string };

export function generateStaticParams() {
  return projects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const project = getProject((await params).slug);
  if (!project) return {};
  return {
    title: `${project.title} — Marmik Soni`,
    description: `${project.tagline} ${project.role}, ${project.year}.`,
  };
}

export default async function CaseStudyPage({ params }: { params: Promise<Params> }) {
  const project = getProject((await params).slug);
  if (!project) notFound();

  const next = getNextProject(project.slug);

  return (
    <>
      <main id="top" className={styles.main}>
        {/* Title, then the facts in three columns. */}
        <Reveal when="load" className={styles.header}>
          <h1 className={`${styles.title} trim`} data-reveal="">
            {project.title}
          </h1>
          <dl className={styles.facts}>
            <div className={styles.fact}>
              <dt className="trim" data-reveal="">
                Role
              </dt>
              <dd className="trim" data-reveal="">
                {project.role}
              </dd>
            </div>
            <div className={styles.fact}>
              <dt className="trim" data-reveal="">
                Built with
              </dt>
              <dd className="trim" data-reveal="">
                {project.stack.join(', ')}
              </dd>
            </div>
            <div className={styles.fact}>
              <dt className="trim" data-reveal="">
                Year
              </dt>
              <dd className="trim" data-reveal="">
                {project.year}
              </dd>
            </div>
          </dl>
        </Reveal>

        {/* The first picture, with the round "Live site" button on its top edge.
            The button is a sibling of the picture, not inside it, because the
            picture clips whatever overflows it. */}
        <div className={styles.hero}>
          <Picture when="load" className={styles.cover}>
            <Image
              src={project.image.src}
              alt={project.image.alt}
              fill
              priority
              placeholder="blur"
              sizes="100vw"
            />
          </Picture>
          {project.liveUrl && <LiveButton href={project.liveUrl} className={styles.live} />}
        </div>

        <section className={styles.story} aria-label="Case study">
          {project.story.map((part) => (
            <Reveal key={part.heading} className={styles.block}>
              <h2 className={`${styles.label} trim`} data-reveal="">
                {part.heading}
              </h2>
              <p className={`${styles.text} trim`} data-reveal="">
                {part.body}
              </p>
            </Reveal>
          ))}
        </section>

        {/* One full-width band per picture. The band is the project's colour;
            the picture rises into it as it scrolls into view. */}
        {project.scenes.length > 0 && (
          <div className={styles.scenes}>
            {project.scenes.map((scene) => (
              <div
                key={scene.alt}
                className={`${styles.scene} ${scene.fit === 'full' ? styles.sceneFull : styles.sceneFramed}`}
                style={scene.tone ? ({ '--tone': scene.tone } as CSSProperties) : undefined}
              >
                <Picture className={styles.sceneImage}>
                  <Image
                    src={scene.src}
                    alt={scene.alt}
                    fill
                    placeholder="blur"
                    sizes={scene.fit === 'full' ? '100vw' : '(max-width: 768px) 100vw, 64vw'}
                  />
                </Picture>
              </div>
            ))}
          </div>
        )}

        {next && (
          <section className={styles.next} aria-label="Next project">
            {/* One link over the label, title and picture. "All work" sits outside
                it, so the two never overlap. */}
            <div className={styles.nextCase} data-project="">
              <Reveal className={styles.nextHeader}>
                <p className={`${styles.nextLabel} trim`} data-reveal="">
                  Next project
                </p>
                <h2 className={`${styles.nextTitle} trim`} data-reveal="">
                  <span className="project-underline">{next.title}</span>
                </h2>
              </Reveal>
              <Picture className={styles.nextPhoto}>
                <Image
                  src={next.image.src}
                  alt={next.image.alt}
                  fill
                  placeholder="blur"
                  sizes="(max-width: 768px) 80vw, 30vw"
                />
              </Picture>
              <TransitionLink
                href={`/work/${next.slug}`}
                label={next.title}
                className={styles.nextLink}
                aria-label={`Next project: ${next.title}`}
              />
            </div>

            <Reveal className={styles.allWork}>
              {/* Not split: it is a link, and splitting rewrites the text. */}
              <RevealItem>
                <TransitionLink href="/work" className={pill.pill}>
                  All work
                </TransitionLink>
              </RevealItem>
            </Reveal>
          </section>
        )}
      </main>

      <Footer />
    </>
  );
}
