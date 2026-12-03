import Image from 'next/image';
import portraitImg from '../../../public/images/portrait.jpg';
import { Picture } from '@/components/Picture/Picture';
import { Reveal } from '@/components/Reveal/Reveal';
import { SetParagraph } from '@/components/SetParagraph/SetParagraph';
import { aboutAside, aboutIntro, aboutLead } from '@/content/about';
import styles from './Editorial.module.css';

/**
 * The About text and portrait. On the home page it is a section (with a hidden
 * heading and the space above every section). On the About page (`standalone`)
 * the page supplies the visible heading and the space above, and the text, which
 * is on screen as the page opens, reveals on load.
 */
export function Editorial({ standalone = false }: { standalone?: boolean }) {
  return (
    <section
      className={`${styles.editorial} ${standalone ? styles.standalone : ''}`}
      id={standalone ? undefined : 'about'}
      aria-label="About"
    >
      {!standalone && <h2 className="sr-only">About</h2>}

      {/* Row 1: the opening paragraph, set in large type. */}
      <SetParagraph
        text={aboutIntro}
        className={styles.intro}
        when={standalone ? 'load' : 'scroll'}
      />

      {/* Row 2: the portrait, with the rest of the text beside it. */}
      <Picture className={styles.imageWrapper}>
        <Image
          src={portraitImg}
          alt="Portrait of Marmik Soni"
          className={styles.image}
          fill
          placeholder="blur"
          sizes="(max-width: 768px) 100vw, 50vw"
        />
      </Picture>
      <Reveal className={styles.textWrapper}>
        <p className={`${styles.lead} trim`} data-reveal="">
          {aboutLead}
        </p>
        <p className={`${styles.lead} ${styles.aside} trim`} data-reveal="">
          {aboutAside}
        </p>
      </Reveal>
    </section>
  );
}
