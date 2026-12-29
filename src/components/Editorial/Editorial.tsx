import Image from 'next/image';
import portraitImg from '../../../public/images/portrait.jpg';
import { Picture } from '@/components/Picture/Picture';
import { Reveal } from '@/components/Reveal/Reveal';
import { aboutAside, aboutLead } from '@/content/about';
import styles from './Editorial.module.css';

/**
 * The About text and portrait on the home page: a section with a hidden heading
 * and the space above every section. (The About page has its own layout, in
 * app/about.)
 */
export function Editorial() {
  return (
    <section className={styles.editorial} id="about" aria-label="About">
      <h2 className="sr-only">About</h2>

      {/* On phones and small tablets the portrait is in the hero instead (Hero.tsx). */}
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
