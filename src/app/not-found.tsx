import type { Metadata } from 'next';
import { PillLink } from '@/components/PillButton/PillLink';
import { Reveal } from '@/components/Reveal/Reveal';
import styles from './not-found.module.css';

export const metadata: Metadata = {
  title: 'Page not found — Marmik Soni',
};

export default function NotFound() {
  return (
    <main id="top" className={styles.main}>
      <div className={styles.content}>
        <Reveal when="load" className={styles.words}>
          <h1 className={`${styles.heading} trim`} data-reveal="">
            This page isn’t here.
          </h1>
          <p className={`${styles.text} trim sans`} data-reveal="">
            The link may be old, or the address may have a typo.
          </p>
        </Reveal>
        {/* Not in the reveal: only text is revealed, never a button (AGENTS.md, section 6). */}
        <PillLink href="/">Back home</PillLink>
      </div>
    </main>
  );
}
