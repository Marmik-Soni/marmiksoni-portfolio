'use client';

import { useEffect, useRef, useState, type MouseEvent } from 'react';
import styles from './Contact.module.css';

const EMAIL = 'hello@marmiksoni.co';

const links = [
  { href: 'https://calendar.app.google/XwTzec2SdUAKvJTN6', label: 'Intro Call' },
  { href: 'https://linkedin.com/in/marmiksoni', label: 'LinkedIn' },
  { href: 'https://bsky.app/profile/marmiksoni.co', label: 'Bluesky' },
];

export function Contact() {
  const [copied, setCopied] = useState(false);
  const resetTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimer.current) window.clearTimeout(resetTimer.current);
    };
  }, []);

  // The link is a real mailto: so it works without JS. With JS, copy the
  // address instead (many visitors have no desktop mail client set up),
  // matching the behaviour of the live Coming Soon page.
  const handleEmailClick = async (event: MouseEvent<HTMLAnchorElement>) => {
    if (!navigator.clipboard) return; // fall through to mailto:
    event.preventDefault();
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      if (resetTimer.current) window.clearTimeout(resetTimer.current);
      resetTimer.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${EMAIL}`;
    }
  };

  return (
    <footer className={`grid-12 ${styles.contact}`} id="contact">
      <h2 className={styles.heading}>
        Have a project in mind?
        <br />
        Drop me a line.
      </h2>

      <a href={`mailto:${EMAIL}`} className={styles.email} onClick={handleEmailClick}>
        {copied ? 'Copied to clipboard' : EMAIL}
      </a>
      <span className={styles.srOnly} aria-live="polite">
        {copied ? 'Email address copied to clipboard' : ''}
      </span>

      <ul className={styles.links}>
        {links.map((link) => (
          <li key={link.href}>
            <a href={link.href} target="_blank" rel="noopener noreferrer" className={styles.link}>
              {link.label}
            </a>
          </li>
        ))}
      </ul>

      {/* The page is prerendered at build time, so the year can differ from
          the visitor's clock after New Year until the next deploy. */}
      <p className={styles.legal} suppressHydrationWarning>
        © {new Date().getFullYear()} Marmik Soni
      </p>
    </footer>
  );
}
