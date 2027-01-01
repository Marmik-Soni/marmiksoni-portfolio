import type { Metadata } from 'next';
import Image from 'next/image';
import portraitImg from '../../../public/images/portrait.jpg';
import { Achievements } from '@/components/Achievements/Achievements';
import { Footer } from '@/components/Footer/Footer';
import { Headline } from '@/components/Headline/Headline';
import { PageReady } from '@/components/PageTransition/PageReady';
import { Picture } from '@/components/Picture/Picture';
import { Reveal } from '@/components/Reveal/Reveal';
import { aboutAside, aboutIntroRest, aboutLead, aboutTitle } from '@/content/about';
import styles from './about.module.css';

export const metadata: Metadata = {
  title: 'About — Marmik Soni',
  description:
    'Marmik Soni is a designer and developer who pairs design thinking with technical precision. Google UX Design and Data Analytics certified.',
};

export default function AboutPage() {
  return (
    <>
      <main id="top" className={styles.main}>
        {/* A two-line title, then a hairline with a round mark at its end. */}
        <Headline lines={aboutTitle} className={`page-title trim ${styles.title}`} />

        <div className={styles.rule} aria-hidden="true">
          <Picture when="load" className={styles.ball}>
            <svg viewBox="0 0 24 24" focusable="false" className={styles.ballIcon}>
              <path
                d="M12 4v15M6 13.5l6 6 6-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Picture>
        </div>

        {/* The text on the left (with a small arrow), the portrait on the right. */}
        <section className={styles.story} aria-label="About me" data-reveal-pack="">
          <Reveal className={styles.text}>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" className={styles.arrow}>
              <path
                d="M4 12h16M14 6l6 6-6 6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <p className={`${styles.para} trim sans`} data-reveal="">
              {aboutIntroRest}
            </p>
            <p className={`${styles.para} trim sans`} data-reveal="">
              {aboutLead}
            </p>
            <p className={`${styles.para} ${styles.aside} trim sans`} data-reveal="">
              {aboutAside}
            </p>
          </Reveal>

          <Picture className={styles.photo}>
            <Image
              src={portraitImg}
              alt="Portrait of Marmik Soni"
              className={styles.image}
              fill
              placeholder="blur"
              sizes="(max-width: 768px) 100vw, 60vw"
            />
          </Picture>
        </section>

        <Achievements />
      </main>

      <Footer />
      <PageReady />
    </>
  );
}
