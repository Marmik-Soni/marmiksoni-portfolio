import { processSteps } from '@/content/process';
import { Services } from './Services';
import styles from './Process.module.css';

/** The services, seen by scrolling (docs/FRAME_PLAN.md, "The services"). */
export function Process() {
  return (
    <section className={styles.process} id="process" aria-label="Services">
      <h2 className="sr-only">Services</h2>
      <Services services={processSteps} />
    </section>
  );
}
