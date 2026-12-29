'use client';

import { useEffect } from 'react';
import './globals.css';
import pill from '@/components/PillButton/pill.module.css';
import { preferredTheme } from '@/components/providers/ThemeProvider';
import { fluidScale } from '@/lib/fluidScale';
import styles from './not-found.module.css';

/**
 * The last resort: what error.tsx cannot catch, because the layout around every page broke
 * (the navbar, a provider). It replaces the whole document, so it brings its own styles,
 * theme and scale, and uses nothing that could be the part that broke.
 */
export default function GlobalError({ error }: { error: unknown }) {
  useEffect(() => {
    console.error(error);
    const root = document.documentElement;
    root.setAttribute('data-theme', preferredTheme());
    root.style.setProperty('--p', fluidScale(root.clientWidth).toFixed(4));
  }, [error]);

  return (
    <html lang="en">
      <body>
        <title>Something broke — Marmik Soni</title>
        <div className="page">
          <main className={styles.main}>
            <div className={styles.content}>
              <h1 className={`${styles.heading} trim`}>Something broke.</h1>
              <p className={`${styles.text} trim sans`}>
                That’s on me, not you. Loading the page again usually fixes it.
              </p>
              <button type="button" className={pill.pill} onClick={() => window.location.reload()}>
                Load again
              </button>
            </div>
          </main>
        </div>
      </body>
    </html>
  );
}
