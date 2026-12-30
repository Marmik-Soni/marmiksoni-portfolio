import { processSteps } from '@/content/process';
import { ServicePicker } from './ServicePicker';
import styles from './Process.module.css';

/**
 * The services: one photo, the five names, and what the chosen one is about. Hovering, tapping
 * or focusing a name chooses it (ServicePicker, docs/FRAME_PLAN.md, "The services").
 */
export function Process() {
  return (
    <section className={styles.process} id="process" aria-label="Services">
      <h2 className="sr-only">Services</h2>
      <ServicePicker services={processSteps} />
    </section>
  );
}
