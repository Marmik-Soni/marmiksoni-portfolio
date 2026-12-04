'use client';

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type TransitionEvent,
} from 'react';
import { contactCopy } from '@/content/contactCopy';
import { site } from '@/content/site';
import { useMagnetic } from '@/hooks/useMagnetic';
import { COPY, MAGNET, prefersReducedMotion } from '@/lib/motion';
import styles from './EmailLink.module.css';

/**
 * A real mailto: link, so it works without JavaScript. With JavaScript it
 * copies the address instead (many visitors have no desktop mail app), the
 * same behaviour as the live Coming Soon page. The address then gives way to
 * "Copied to clipboard" and quickly comes back, in the same ease in and out as the
 * contact form's Send button (see EmailLink.module.css).
 */
export function EmailLink({ className }: { className?: string }) {
  const [copied, setCopied] = useState(false);
  const resetTimer = useRef<number | null>(null);
  const box = useRef<HTMLSpanElement>(null);
  const address = useRef<HTMLSpanElement>(null);
  const note = useRef<HTMLSpanElement>(null);
  const mounted = useRef(false);
  // A gentle lean toward the pointer, like the other links in the contact details.
  const magnet = useMagnetic(MAGNET.gentle);

  useEffect(() => {
    return () => {
      if (resetTimer.current) window.clearTimeout(resetTimer.current);
    };
  }, []);

  // The box eases from the width of what it shows to the width of what comes next
  // (the link's underline is as wide as the box, so it follows). A width in pixels
  // is set for the move and kept while the note shows; once the address is back the
  // box returns to its natural width, which follows the text size as the screen
  // changes.
  useLayoutEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    const el = box.current;
    const next = (copied ? note : address).current;
    if (!el || !next || prefersReducedMotion()) return;

    const from = el.getBoundingClientRect().width;
    const to = next.getBoundingClientRect().width;
    if (Math.abs(from - to) < 0.5) return;

    el.style.width = `${from}px`;
    void el.offsetWidth; // let the browser see where it starts
    el.style.width = `${to}px`;
  }, [copied]);

  // Only once the address is back: its width is the box's natural one. While the note
  // shows, the box keeps the note's own (narrower) width.
  const settleWidth = (event: TransitionEvent<HTMLSpanElement>) => {
    if (!copied && event.target === event.currentTarget && event.propertyName === 'width') {
      event.currentTarget.style.width = '';
    }
  };

  const handleClick = async (event: MouseEvent<HTMLAnchorElement>) => {
    if (!navigator.clipboard) return; // fall through to mailto:
    event.preventDefault();
    try {
      await navigator.clipboard.writeText(site.email);
      setCopied(true);
      if (resetTimer.current) window.clearTimeout(resetTimer.current);
      resetTimer.current = window.setTimeout(() => setCopied(false), COPY.hold);
    } catch {
      window.location.href = `mailto:${site.email}`;
    }
  };

  return (
    <>
      <a ref={magnet} href={`mailto:${site.email}`} className={className} onClick={handleClick}>
        <span ref={box} className={styles.swap} onTransitionEnd={settleWidth}>
          <span ref={address} className={`${styles.word} ${styles.email}`} data-show={!copied}>
            {site.email}
          </span>
          {/* Said by the live region below, so not read twice. */}
          <span
            ref={note}
            className={`${styles.word} ${styles.note}`}
            data-show={copied}
            aria-hidden="true"
          >
            {contactCopy.details.copied}
          </span>
        </span>
      </a>
      <span className="sr-only" aria-live="polite">
        {copied ? 'Email address copied to clipboard' : ''}
      </span>
    </>
  );
}
