'use client';

import { useEffect } from 'react';
import pill from '@/components/PillButton/pill.module.css';
import { Reveal } from '@/components/Reveal/Reveal';
import { useMagnetic } from '@/hooks/useMagnetic';
import { MAGNET } from '@/lib/motion';
import { tapIn } from '@/lib/tap';
import styles from './not-found.module.css';

/** Shown in place of a page that broke, under the navbar, set like the 404 page. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const retryRef = useMagnetic(MAGNET.strong);

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main id="top" className={styles.main}>
      <div className={styles.content}>
        <Reveal when="load" className={styles.words}>
          <h1 className={`${styles.heading} trim`} data-reveal="">
            Something broke.
          </h1>
          <p className={`${styles.text} trim sans`} data-reveal="">
            That’s on me, not you. Trying again usually fixes it.
          </p>
        </Reveal>
        <button
          ref={retryRef}
          type="button"
          className={pill.pill}
          onClick={(event) => {
            tapIn(event);
            retry();
          }}
        >
          Try again
        </button>
      </div>
    </main>
  );
}
