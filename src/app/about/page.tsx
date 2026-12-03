import type { Metadata } from 'next';
import { Achievements } from '@/components/Achievements/Achievements';
import { Editorial } from '@/components/Editorial/Editorial';
import { Footer } from '@/components/Footer/Footer';
import { Reveal } from '@/components/Reveal/Reveal';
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
        {/* The title, then who I am and a portrait. */}
        <div className={styles.top}>
          <Reveal when="load">
            <h1 className={`${styles.title} trim`} data-reveal="">
              About
            </h1>
          </Reveal>
          <Editorial standalone />
        </div>

        <Achievements className={styles.achievements} />
      </main>

      <Footer />
    </>
  );
}
