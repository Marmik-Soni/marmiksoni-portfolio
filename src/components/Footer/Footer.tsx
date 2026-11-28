'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { site } from '@/content/site';
import { useMagnetic } from '@/hooks/useMagnetic';
import { gsap, SplitText, useGSAP } from '@/lib/gsap';
import { MAGNET, prefersReducedMotion } from '@/lib/motion';
import styles from './Footer.module.css';

function FooterCta() {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const buttonRef = useMagnetic(MAGNET.strong);

  useGSAP(() => {
    const heading = headingRef.current;
    if (!heading || prefersReducedMotion()) return;

    // Word-by-word rise out of a mask. SplitText keeps the full sentence
    // readable for screen readers while the words are split.
    SplitText.create(heading, {
      type: 'words',
      mask: 'words',
      wordsClass: 'split-word',
      autoSplit: true,
      onSplit(self) {
        return gsap.from(self.words, {
          yPercent: 110,
          duration: 0.9,
          stagger: 0.02,
          ease: 'power4.out',
          scrollTrigger: { trigger: heading, start: 'top 85%', once: true },
          // Restore the plain text: no masks or transforms left behind.
          onComplete: () => {
            self.revert();
          },
        });
      },
    });
  });

  return (
    <div className={styles.cta}>
      <h2 ref={headingRef} className={styles.heading}>
        {site.footerHeading}
      </h2>
      <Link ref={buttonRef} href={site.contact.href} className={styles.button}>
        {site.contact.label}
      </Link>
    </div>
  );
}

function SocialLink({ href, label }: { href: string; label: string }) {
  const ref = useMagnetic(MAGNET.soft);

  return (
    <a ref={ref} href={href} target="_blank" rel="noopener noreferrer" className={styles.link}>
      {label}
    </a>
  );
}

interface FooterProps {
  /**
   * For the contact page: no headline, button or social links, because the
   * page already shows them. Only the copyright line remains.
   */
  compact?: boolean;
}

export function Footer({ compact = false }: FooterProps) {
  return (
    <footer className={compact ? styles.footerCompact : styles.footer}>
      {!compact && <FooterCta />}

      <div className={styles.bottom}>
        {!compact && (
          <ul className={styles.socials}>
            {site.socials.map((social) => (
              <li key={social.href}>
                <SocialLink {...social} />
              </li>
            ))}
          </ul>
        )}
        {/* The page is prerendered at build time, so the year can differ from
            the visitor's clock after New Year until the next deploy. */}
        <p suppressHydrationWarning>
          © {new Date().getFullYear()} {site.name}
        </p>
      </div>
    </footer>
  );
}
