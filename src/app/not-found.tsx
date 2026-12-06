import type { Metadata } from 'next';
import { TransitionLink } from '@/components/PageTransition/PageTransition';
import pill from '@/components/PillButton/pill.module.css';
import { Reveal, RevealItem } from '@/components/Reveal/Reveal';
import styles from './not-found.module.css';

export const metadata: Metadata = {
  title: 'Page not found — Marmik Soni',
};

export default function NotFound() {
  return (
    <main id="top" className={styles.main}>
      <Reveal when="load" className={styles.content}>
        <h1 className={`${styles.heading} trim`} data-reveal="">
          This page isn’t here.
        </h1>
        <p className={`${styles.text} trim sans`} data-reveal="">
          The link may be old, or the address may have a typo.
        </p>
        <RevealItem>
          <TransitionLink href="/" className={pill.pill} settle>
            Back home
          </TransitionLink>
        </RevealItem>
      </Reveal>
    </main>
  );
}
