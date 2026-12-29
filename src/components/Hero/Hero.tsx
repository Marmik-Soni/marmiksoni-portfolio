import { Headline } from '@/components/Headline/Headline';
import { Reveal } from '@/components/Reveal/Reveal';
import styles from './Hero.module.css';

export function Hero() {
  return (
    <Reveal as="section" when="load" className={styles.hero} id="top">
      <Headline lines={['Web', 'Designer', '& Developer']} className={`${styles.title} trim`} />
      {/* No forced line break: the lede takes the room beside the headline and wraps
          (balanced) to fit it, two lines when there is plenty, more when there is not. */}
      <p className={`${styles.lede} trim sans`} data-reveal="">
        Shaping web experiences around user journeys and business goals.
      </p>
    </Reveal>
  );
}
