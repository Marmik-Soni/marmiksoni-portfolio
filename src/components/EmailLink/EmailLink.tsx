'use client';

import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { site } from '@/content/site';

/**
 * A real mailto: link, so it works without JavaScript. With JavaScript it
 * copies the address instead (many visitors have no desktop mail app), the
 * same behaviour as the live Coming Soon page.
 */
export function EmailLink({ className }: { className?: string }) {
  const [copied, setCopied] = useState(false);
  const resetTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimer.current) window.clearTimeout(resetTimer.current);
    };
  }, []);

  const handleClick = async (event: MouseEvent<HTMLAnchorElement>) => {
    if (!navigator.clipboard) return; // fall through to mailto:
    event.preventDefault();
    try {
      await navigator.clipboard.writeText(site.email);
      setCopied(true);
      if (resetTimer.current) window.clearTimeout(resetTimer.current);
      resetTimer.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${site.email}`;
    }
  };

  return (
    <>
      <a href={`mailto:${site.email}`} className={className} onClick={handleClick}>
        {copied ? 'Copied to clipboard' : site.email}
      </a>
      <span className="sr-only" aria-live="polite">
        {copied ? 'Email address copied to clipboard' : ''}
      </span>
    </>
  );
}
