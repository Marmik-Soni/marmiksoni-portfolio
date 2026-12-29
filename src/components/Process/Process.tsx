import { Reveal } from '@/components/Reveal/Reveal';
import { SetParagraph } from '@/components/SetParagraph/SetParagraph';
import { aboutIntro } from '@/content/about';
import { processSteps } from '@/content/process';
import styles from './Process.module.css';

/**
 * The process, as a short list of steps: an intro paragraph, then a small step
 * label, a big title and the description beside it for each. Text only. Rows
 * are told apart by space, never by lines (docs/FRAME_PLAN.md, "Process").
 */
export function Process() {
  return (
    <section className={styles.process} id="process" aria-label="Process">
      <h2 className="sr-only">Process</h2>
      <SetParagraph text={aboutIntro} />

      <ol className={styles.list}>
        {processSteps.map((step, index) => (
          <Reveal as="li" key={step.title} className={styles.item}>
            <span className={`${styles.num} trim sans`} data-reveal="">
              Step {index + 1}
            </span>
            <h3 className={`${styles.title} trim`} data-reveal="">
              {step.title}
            </h3>
            <p className={`${styles.desc} trim sans`} data-reveal="">
              {step.description}
            </p>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}
