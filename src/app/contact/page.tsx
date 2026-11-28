import type { Metadata } from 'next';
import { EmailLink } from '@/components/EmailLink/EmailLink';
import { Footer } from '@/components/Footer/Footer';
import { site } from '@/content/site';
import styles from './contact.module.css';

export const metadata: Metadata = {
  title: 'Contact — Marmik Soni',
  description: 'Get in touch with Marmik Soni by email or book an intro call.',
};

// Basic version: details only. The message form is added together with the
// email service that sends it, so there is never a form that goes nowhere.
export default function ContactPage() {
  const links = [site.introCall, ...site.socials];

  return (
    <>
      <main className={`grid-12 ${styles.main}`} id="top">
        <h1 className={styles.heading}>Let’s talk.</h1>

        <div className={styles.details}>
          <p className={styles.intro}>
            Tell me about your project. Email me, or book a short intro call.
          </p>

          <EmailLink className={`${styles.email} ${styles.underline}`} />

          <ul className={styles.links}>
            {links.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.underline}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>

          <p className={styles.availability}>Available for new opportunities.</p>
        </div>
      </main>

      <Footer compact />
    </>
  );
}
