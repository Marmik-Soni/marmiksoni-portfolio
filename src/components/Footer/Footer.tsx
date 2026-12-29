'use client';

import { useEffect, useRef, type Ref } from 'react';
import { EmailLink } from '@/components/EmailLink/EmailLink';
import { MagneticLink } from '@/components/MagneticLink/MagneticLink';
import { TransitionLink } from '@/components/PageTransition/PageTransition';
import pill from '@/components/PillButton/pill.module.css';
import { LocalTime } from '@/components/LocalTime/LocalTime';
import { glideToEnd } from '@/components/providers/SmoothScrollProvider';
import { Reveal } from '@/components/Reveal/Reveal';
import { contactCopy } from '@/content/contactCopy';
import { site } from '@/content/site';
import { useMagnetic } from '@/hooks/useMagnetic';
import { gsap, useGSAP } from '@/lib/gsap';
import { CURTAIN, MAGNET, prefersReducedMotion } from '@/lib/motion';
import styles from './Footer.module.css';

interface CtaProps {
  ref?: Ref<HTMLDivElement>;
  /** The page above the footer: its bottom edge is what uncovers the headline. */
  page: () => Element | null;
}

function FooterCta({ ref, page }: CtaProps) {
  const buttonRef = useMagnetic(MAGNET.strong);

  return (
    <div ref={ref} className={styles.cta}>
      {/* The footer sits still under the page, so the headline cannot wait for itself
          to scroll into view: it waits for the page's bottom edge to climb. */}
      <Reveal trigger={page} start={CURTAIN.revealStart}>
        <h2 className={styles.heading} data-reveal="">
          {site.footerHeading}
        </h2>
      </Reveal>
      <TransitionLink
        ref={buttonRef}
        href={site.contact.href}
        className={`${pill.pill} ${styles.button}`}
        settle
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
  const footerRef = useRef<HTMLElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const shadeRef = useRef<HTMLDivElement>(null);
  const page = () => footerRef.current?.previousElementSibling ?? null;

  // The curtain (globals.css "Footer curtain") can only uncover a footer that fits on one
  // screen. A taller one (a short landscape phone, a page zoomed a long way) is left to
  // scroll like any block. It fits as long as its words do not push it past its own
  // min-height, which does not depend on whether a phone's bars are on screen just now.
  useEffect(() => {
    const footer = footerRef.current;
    if (compact || !footer) return;

    const fit = () => {
      footer.dataset.curtain =
        footer.offsetHeight <= parseFloat(getComputedStyle(footer).minHeight) + 1 ? '' : 'off';
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(footer);
    window.addEventListener('resize', fit);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', fit);
    };
  }, [compact]);

  // As the page's bottom edge climbs from the bottom of the screen to its top, the headline
  // and button settle up into place and the shade thins out.
  // Scrubbed with the scroll, so it is exactly as fast as the wheel: nothing of its own.
  useGSAP(
    () => {
      const footer = footerRef.current;
      const cta = ctaRef.current;
      const shade = shadeRef.current;
      const above = page();
      if (compact || !footer || !cta || !shade || !above || prefersReducedMotion()) return;

      gsap
        .timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: above,
            start: 'bottom bottom',
            // Not worked out from the screen's height: with a phone's bars hidden the page
            // ends sooner than it was measured to, and the shade would never clear.
            end: 'bottom top+=2',
            scrub: true,
            invalidateOnRefresh: true,
          },
        })
        .fromTo(
          cta,
          { y: CURTAIN.rise },
          {
            y: 0,
            // AGENTS.md §2: no transform left on the text at rest.
            onComplete: () => {
              cta.style.transform = 'none';
            },
          },
          0
        )
        .fromTo(shade, { opacity: CURTAIN.shade }, { opacity: 0 }, 0);
    },
    { dependencies: [compact] }
  );

  // Something in the footer got the keyboard's focus while the page still covers it: the
  // browser thinks the footer is already on screen, so open the curtain ourselves.
  const handleFocus = () => {
    const footer = footerRef.current;
    const above = page();
    if (compact || !footer || !above || footer.dataset.curtain === 'off') return;
    if (above.getBoundingClientRect().bottom > 1) glideToEnd();
  };

  return (
    <footer
      ref={footerRef}
      className={compact ? styles.footerCompact : styles.footer}
      data-curtain={compact ? undefined : ''}
      onFocus={handleFocus}
    >
      {!compact && <FooterCta ref={ctaRef} page={page} />}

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

      {!compact && <div ref={shadeRef} className={styles.shade} aria-hidden="true" />}
    </footer>
  );
}
