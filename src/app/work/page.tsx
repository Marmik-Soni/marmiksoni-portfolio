import type { Metadata } from 'next';
import { Footer } from '@/components/Footer/Footer';
import { Headline } from '@/components/Headline/Headline';
import { PageReady } from '@/components/PageTransition/PageReady';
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
        <Headline lines={['Creating next level', 'digital products']} className="page-title trim" />

        <WorkIndex />
      </main>

      <Footer />
      <PageReady />
    </>
  );
}
