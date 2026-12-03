'use client';

import { TransitionLink } from '@/components/PageTransition/PageTransition';
import pill from '@/components/PillButton/pill.module.css';
import { Reveal } from '@/components/Reveal/Reveal';
import { site } from '@/content/site';
import { useMagnetic } from '@/hooks/useMagnetic';
import { MAGNET } from '@/lib/motion';
import styles from './Footer.module.css';

function FooterCta() {
  const buttonRef = useMagnetic(MAGNET.strong);

  return (
    <div className={styles.cta}>
      <Reveal>
        <h2 className={styles.heading} data-reveal="">
          {site.footerHeading}
        </h2>
      </Reveal>
      <TransitionLink
        ref={buttonRef}
        href={site.contact.href}
        className={`${pill.pill} ${styles.button}`}
      >
        {site.contact.label}
      </TransitionLink>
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

      <div className={`${styles.bottom} sans`}>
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
