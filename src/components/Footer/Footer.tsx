'use client';

import { EmailLink } from '@/components/EmailLink/EmailLink';
import { MagneticLink } from '@/components/MagneticLink/MagneticLink';
import { TransitionLink } from '@/components/PageTransition/PageTransition';
import pill from '@/components/PillButton/pill.module.css';
import { LocalTime } from '@/components/LocalTime/LocalTime';
import { Reveal } from '@/components/Reveal/Reveal';
import { contactCopy } from '@/content/contactCopy';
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
  // The same gentle lean as the links in the contact details.
  const ref = useMagnetic(MAGNET.gentle);

  return (
    <a ref={ref} href={href} target="_blank" rel="noopener noreferrer" className={styles.link}>
      {label}
    </a>
  );
}

interface FooterProps {
  /**
   * For the contact page: no headline and button (the page is the call to action),
   * but the same bottom row of copyright, local time and socials.
   */
  compact?: boolean;
}

export function Footer({ compact = false }: FooterProps) {
  return (
    <footer className={compact ? styles.footerCompact : styles.footer}>
      {!compact && <FooterCta />}

      {/* Small label over a value, in groups: copyright and local time on the left,
          socials on the right; on a phone the socials come first, then a line, then
          the other two side by side. On the contact page's stacked layout (below
          768px) "Reach me" joins the socials in that top row, each with its links one
          under the other, in the same two columns as the pair below the line. */}
      <div className={`${styles.bottom} sans`}>
        <dl className={styles.meta}>
          <div className={`${styles.group} ${styles.first}`}>
            <dt className={styles.label}>{site.footerLabels.copyright}</dt>
            {/* The page is prerendered at build time, so the year can differ from
                the visitor's clock after New Year until the next deploy. */}
            <dd className={styles.value} suppressHydrationWarning>
              © {new Date().getFullYear()} {site.name}
            </dd>
          </div>
          <div className={`${styles.group} ${styles.second}`}>
            <dt className={styles.label}>{site.footerLabels.time}</dt>
            <dd className={styles.value}>
              <LocalTime />
            </dd>
          </div>
        </dl>

        <div className={styles.connect}>
          {compact && (
            // Beside the form on wider screens, so only shown where the page is stacked.
            <div className={`${styles.group} ${styles.first} ${styles.reach}`}>
              <p id="footer-reach" className={styles.label}>
                {contactCopy.details.reach}
              </p>
              <ul className={`${styles.stack} ${styles.value}`} aria-labelledby="footer-reach">
                <li>
                  <EmailLink className={styles.link} />
                </li>
                <li>
                  <MagneticLink {...site.introCall} className={styles.link} />
                </li>
              </ul>
            </div>
          )}
          <div className={`${styles.group} ${styles.second}`}>
            <p id="footer-socials" className={styles.label}>
              {site.footerLabels.socials}
            </p>
            <ul className={`${styles.socials} ${styles.value}`} aria-labelledby="footer-socials">
              {site.socials.map((social) => (
                <li key={social.href}>
                  <SocialLink {...social} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
