import type { Metadata } from 'next';
import { ContactForm } from '@/components/ContactForm/ContactForm';
import { EmailLink } from '@/components/EmailLink/EmailLink';
import { Footer } from '@/components/Footer/Footer';
import { LocalTime } from '@/components/LocalTime/LocalTime';
import { Reveal, RevealItem } from '@/components/Reveal/Reveal';
import { contactCopy as copy } from '@/content/contactCopy';
import { site } from '@/content/site';
import styles from './contact.module.css';

export const metadata: Metadata = {
  title: 'Contact — Marmik Soni',
  description: 'Send Marmik Soni a message, email directly or book an intro call.',
};

function ExternalLink({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={styles.underline}>
      {label}
    </a>
  );
}

export default function ContactPage() {
  return (
    <>
      {/* Order matters on phones: heading, then the form, then the details. */}
      <main id="top" className={`grid-12 ${styles.main}`}>
        <Reveal when="load" className={styles.header}>
          <h1 className={styles.heading} data-reveal="">
            {copy.heading}
          </h1>
        </Reveal>

        <div className={styles.form}>
          <ContactForm />
        </div>

        <Reveal as="aside" when="load" className={styles.aside}>
          <section>
            <h2 className={styles.label} data-reveal="">
              {copy.details.reach}
            </h2>
            {/* Not split: React swaps this text after copying. */}
            <RevealItem>
              <EmailLink className={styles.underline} />
            </RevealItem>
            <RevealItem>
              <ExternalLink {...site.introCall} />
            </RevealItem>
          </section>

          <section>
            <h2 className={styles.label} data-reveal="">
              {copy.details.elsewhere}
            </h2>
            {site.socials.map((social) => (
              <RevealItem key={social.href}>
                <ExternalLink {...social} />
              </RevealItem>
            ))}
          </section>

          <section>
            <h2 className={styles.label} data-reveal="">
              {copy.details.now}
            </h2>
            <p data-reveal="">{copy.details.availability}</p>
          </section>

          <section>
            <h2 className={styles.label} data-reveal="">
              {copy.details.time}
            </h2>
            <RevealItem>
              <LocalTime />
            </RevealItem>
          </section>
        </Reveal>
      </main>

      <Footer compact />
    </>
  );
}
