import type { Metadata } from 'next';
import { Footer } from '@/components/Footer/Footer';
import { Reveal } from '@/components/Reveal/Reveal';
import { WorkGrid } from '@/components/WorkGrid/WorkGrid';
import { projects } from '@/content/projects';
import styles from './work.module.css';

export const metadata: Metadata = {
  title: 'Work — Marmik Soni',
  description: 'Selected projects by Marmik Soni: design, interaction and web development.',
};

export default function WorkPage() {
  return (
    <>
      <main id="top" className={styles.main}>
        <Reveal when="load">
          <h1 className={`${styles.title} trim`} data-reveal="">
            Work<sup className={styles.count}>({String(projects.length).padStart(2, '0')})</sup>
          </h1>
        </Reveal>

        <WorkGrid />
      </main>

      <Footer />
    </>
  );
}
