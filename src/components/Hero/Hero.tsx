import Image from 'next/image';
import portraitImg from '../../../public/images/portrait.jpg';
import { Headline } from '@/components/Headline/Headline';
import { Picture } from '@/components/Picture/Picture';
import { Reveal } from '@/components/Reveal/Reveal';
import styles from './Hero.module.css';

export function Hero() {
  return (
    <Reveal as="section" when="load" className={styles.hero} id="top">
      <Headline lines={['Web', 'Designer', '& Developer']} className={`${styles.title} trim`} />
      {/* No forced line break: the lede takes the room beside the headline and wraps
          (balanced) to fit it, two lines when there is plenty, more when there is not. */}
      <p className={`${styles.lede} trim sans`} data-reveal="">
        shaping web experiences around user journeys and business goals.
      </p>
      {/* Phones only, and small windows: the portrait fills what is left of the first
          screen. Other screens have it in the next section (Editorial), and a hidden
          lazy image is never downloaded. */}
      <Picture when="load" className={styles.portrait}>
        <Image
          src={portraitImg}
          alt="Portrait of Marmik Soni"
          className={styles.image}
          fill
          placeholder="blur"
          sizes="100vw"
        />
      </Picture>
    </Reveal>
  );
}
