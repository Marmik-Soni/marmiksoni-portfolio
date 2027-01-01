import Image from 'next/image';
import portraitImg from '../../../public/images/portrait.jpg';
import { Picture } from '@/components/Picture/Picture';
import { SetParagraph } from '@/components/SetParagraph/SetParagraph';
import { aboutIntro } from '@/content/about';
import styles from './Editorial.module.css';

/**
 * The large About paragraph and the portrait, side by side so both are seen at once. On a phone
 * held upright the portrait is in the hero instead (Hero.tsx) and the paragraph is alone here.
 */
export function Editorial() {
  return (
    <div className={styles.editorial} data-reveal-pack="">
      <SetParagraph text={aboutIntro} className={styles.text} />
      <Picture className={styles.portrait}>
        <Image
          src={portraitImg}
          alt="Portrait of Marmik Soni"
          className={styles.image}
          fill
          placeholder="blur"
          sizes="(max-width: 1023px) and (min-aspect-ratio: 1/1) 85vw, 60vw"
        />
      </Picture>
    </div>
  );
}
