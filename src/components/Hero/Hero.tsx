import { Reveal } from '@/components/Reveal/Reveal';
import styles from './Hero.module.css';

export function Hero() {
  return (
    <Reveal as="section" when="load" className={`grid-12 ${styles.hero}`} id="top">
      <h1 className={`${styles.title} trim`} data-reveal="">
        Web <br />
        Designer <br />
        &amp; Developer
      </h1>
      <p className={`${styles.lede} trim sans`} data-reveal="">
        Shaping web experiences around <br />
        user journeys and business goals.
      </p>
    </Reveal>
  );
}
