import Image from 'next/image';
import portraitImg from '../../../public/images/portrait.jpg';
import { Picture } from '@/components/Picture/Picture';
import styles from './Editorial.module.css';

/**
 * The portrait on the home page, between the hero and the large About paragraph that opens
 * the Process steps. On phones and small tablets it is in the hero instead (Hero.tsx), and
 * from 1024px up beside that paragraph (Process.tsx). It had
 * a short text beside it, which said the same as that paragraph; the About page still has it.
 */
export function Editorial() {
  return (
    <div className={styles.editorial}>
      <Picture className={styles.portrait}>
        <Image
          src={portraitImg}
          alt="Portrait of Marmik Soni"
          className={styles.image}
          fill
          placeholder="blur"
          sizes="85vw"
        />
      </Picture>
    </div>
  );
}
