import type { Metadata } from 'next';
import { Footer } from '@/components/Footer/Footer';
import { Reveal } from '@/components/Reveal/Reveal';
import { WorkIndex } from '@/components/WorkIndex/WorkIndex';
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
          <h1 className="page-title trim" data-reveal="">
            Creating next level <br />
            digital products
          </h1>
        </Reveal>

        <WorkIndex />
      </main>

      <Footer />
    </>
  );
}
