import { Reveal } from '@/components/Reveal/Reveal';
import { achievements, achievementsHeading } from '@/content/achievements';
import styles from './Achievements.module.css';

/**
 * The achievements, on a full-width band: a heading, then up to three columns,
 * each a small line of kind, a hairline, a title and a description (the layout
 * of the About reference's "services", docs/FRAME_PLAN.md, "/about"). It takes
 * the page's `--c` (the distance from the screen edge to the band's content)
 * from the page it sits on.
 */
export function Achievements() {
  return (
    <section className={styles.band} aria-labelledby="achievements-heading">
      <Reveal>
        <h2 id="achievements-heading" className={`${styles.heading} trim`} data-reveal="">
          {achievementsHeading}
        </h2>
      </Reveal>

      <ul className={styles.list}>
        {achievements.map((achievement) => (
          <Reveal as="li" key={achievement.title} className={styles.item}>
            <p className={`${styles.kind} trim sans`} data-reveal="">
              {achievement.kind}
            </p>
            <span className={styles.rule} aria-hidden="true" />
            <h3 className={styles.title} data-reveal="">
              {achievement.title}
            </h3>
            <p className={styles.desc} data-reveal="">
              {achievement.description}
            </p>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
