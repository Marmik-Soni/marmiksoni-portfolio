import type { CSSProperties } from 'react';
import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { Picture } from '@/components/Picture/Picture';
import { Footer } from '@/components/Footer/Footer';
import { Headline } from '@/components/Headline/Headline';
import { LiveButton } from '@/components/LiveButton/LiveButton';
import { PageReady } from '@/components/PageTransition/PageReady';
import { TransitionLink } from '@/components/PageTransition/PageTransition';
import { PillLink } from '@/components/PillButton/PillLink';
import { ProjectPreview } from '@/components/ProjectPreview/ProjectPreview';
import { Reveal } from '@/components/Reveal/Reveal';
import { getNextProject, getProject, projects, type Scene } from '@/content/projects';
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

/** The website on one band: in a laptop, on its own, edge to edge, or on three phones. */
function SceneBand({ scene }: { scene: Scene }) {
  if (scene.show === 'phones') {
    return (
      <div className={styles.scene}>
        <div className={styles.phones}>
          {scene.screens.map((screen) => (
            <Picture key={screen.alt} className={styles.phone}>
              <Image
                src={screen.src}
                alt={screen.alt}
                fill
                placeholder="blur"
                sizes="(max-width: 768px) 30vw, 20vw"
              />
            </Picture>
          ))}
        </div>
      </div>
    );
  }

  const image = (
    <Image
      src={scene.src}
      alt={scene.alt}
      fill
      placeholder="blur"
      sizes={scene.show === 'full' ? '100vw' : '(max-width: 768px) 100vw, 70vw'}
    />
  );

  if (scene.show === 'laptop') {
    return (
      <div className={styles.scene}>
        <Picture className={styles.laptop}>
          <div className={styles.lid}>
            <div className={styles.display}>{image}</div>
          </div>
          <div className={styles.base} />
        </Picture>
      </div>
    );
  }

  return (
    <div className={`${styles.scene} ${scene.show === 'full' ? styles.sceneFull : ''}`}>
      <Picture className={scene.show === 'full' ? styles.full : styles.screen}>{image}</Picture>
    </div>
  );
}

export default async function CaseStudyPage({ params }: { params: Promise<Params> }) {
  const project = getProject((await params).slug);
  if (!project) notFound();

  const next = getNextProject(project.slug);

  return (
    <>
      <main id="top" className={styles.main}>
        {/* Title, then the facts in three columns, with the "Live site" button at the
            right end of that row. The button is not text, so it is not marked for
            the reveal (its mask would clip the lean); it comes in on its own. */}
        <Reveal when="load" className={styles.header}>
          <Headline lines={[project.title]} className={`page-title trim ${styles.title}`} />
          <div className={styles.factsRow}>
            <dl className={styles.facts}>
              <div className={styles.fact}>
                <dt className="trim sans" data-reveal="">
                  Role
                </dt>
                <dd className="trim sans" data-reveal="">
                  {project.role}
                </dd>
              </div>
              <div className={styles.fact}>
                <dt className="trim sans" data-reveal="">
                  Built with
                </dt>
                <dd className="trim sans" data-reveal="">
                  {project.stack.join(', ')}
                </dd>
              </div>
              <div className={styles.fact}>
                <dt className="trim sans" data-reveal="">
                  Year
                </dt>
                <dd className="trim sans" data-reveal="">
                  {project.year}
                </dd>
              </div>
            </dl>
            {project.liveUrl && <LiveButton href={project.liveUrl} className={styles.live} />}
          </div>
        </Reveal>

        {/* The first picture. */}
        <Picture when="load" className={styles.cover}>
          <ProjectPreview project={project} sizes="(max-width: 560px) 100vw, 90vw" priority />
        </Picture>

        {/* The project in one breath, large. */}
        <Reveal className={`${styles.chapterText} ${styles.overview}`}>
          <p className={`${styles.label} trim sans`} data-reveal="">
            Overview
          </p>
          <p className={`${styles.summary} trim`} data-reveal="">
            {project.tagline}
          </p>
        </Reveal>

        {/* The chapters: a short title beside its text, then the website itself on
            full-width bands of the project's colour. */}
        <div
          className={styles.chapters}
          style={project.tone ? ({ '--tone': project.tone } as CSSProperties) : undefined}
        >
          {project.chapters.map((chapter) => (
            <section key={chapter.label} className={styles.chapter}>
              <Reveal className={styles.chapterText}>
                <p className={`${styles.label} trim sans`} data-reveal="">
                  {chapter.label}
                </p>
                <h2 className={`${styles.chapterTitle} trim`} data-reveal="">
                  {chapter.title}
                </h2>
                <div className={styles.body}>
                  {chapter.body.map((paragraph) => (
                    <p key={paragraph} className="trim sans" data-reveal="">
                      {paragraph}
                    </p>
                  ))}
                </div>
              </Reveal>
              {chapter.scenes && (
                <div className={styles.scenes}>
                  {chapter.scenes.map((scene) => (
                    <SceneBand
                      key={scene.show === 'phones' ? scene.screens[0].alt : scene.alt}
                      scene={scene}
                    />
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>

        {next && (
          <section className={styles.next} aria-label="Next project">
            {/* One link over the label, title and picture. "All work" sits outside
                it, so the two never overlap. */}
            <div className={styles.nextCase}>
              <Reveal className={styles.nextHeader}>
                <p className={`${styles.nextLabel} trim sans`} data-reveal="">
                  Next project
                </p>
                <h2 className={`${styles.nextTitle} trim`} data-reveal="">
                  {next.title}
                </h2>
              </Reveal>
              <Picture className={styles.nextPhoto}>
                <ProjectPreview project={next} sizes="(max-width: 768px) 80vw, 30vw" />
              </Picture>
              <TransitionLink
                href={`/work/${next.slug}`}
                className={styles.nextLink}
                aria-label={`Next project: ${next.title}`}
              />
            </div>

            <div className={styles.allWork}>
              <PillLink href="/work">All work</PillLink>
            </div>
          </section>
        )}
      </main>

      <Footer />
      <PageReady />
    </>
  );
}
