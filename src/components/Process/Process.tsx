import type { CSSProperties } from 'react';
import Image from 'next/image';
import portraitImg from '../../../public/images/portrait.jpg';
import { Picture } from '@/components/Picture/Picture';
import { Reveal } from '@/components/Reveal/Reveal';
import { SetParagraph } from '@/components/SetParagraph/SetParagraph';
import { aboutIntro } from '@/content/about';
import { processSteps } from '@/content/process';
import { STEPS } from '@/lib/motion';
import { HeldSteps } from './HeldSteps';
import styles from './Process.module.css';

/** The photos take half the page. Below 1024px they are not shown, so never downloaded. */
const SIZES = '50vw';

/**
 * The process: the About intro, then the steps, each a small label, a big title and a
 * description. From 1024px up every one of them has a photo on its right (the portrait for
 * the intro), and the screen holds still while they take turns in the same place (HeldSteps).
 * Below that it is text only (docs/FRAME_PLAN.md, "Process").
 */
export function Process() {
  return (
    <section
      className={styles.process}
      id="process"
      aria-label="Process"
      style={{ '--steps': processSteps.length } as CSSProperties}
    >
      <h2 className="sr-only">Process</h2>
      <HeldSteps>
        <div className={`${styles.slide} ${styles.opening}`} data-slide="">
          <div className={styles.text} data-slide-text="">
            <SetParagraph text={aboutIntro} beside />
          </div>
          <Picture className={styles.frame}>
            <div className={styles.photo} data-slide-photo="">
              <Image
                src={portraitImg}
                alt="Portrait of Marmik Soni"
                className={styles.portrait}
                fill
                placeholder="blur"
                sizes={SIZES}
              />
            </div>
          </Picture>
        </div>

        <ol className={styles.list}>
          {processSteps.map((step, index) => (
            <li key={step.title} className={styles.slide} data-slide="">
              <Reveal className={styles.text} data-slide-text="" skipWhen={STEPS.held}>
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
              <div className={styles.frame}>
                <div className={styles.photo} data-slide-photo="">
                  <Image src={step.photo} alt="" fill placeholder="blur" sizes={SIZES} />
                </div>
              </div>
            </li>
          ))}
        </ol>
      </HeldSteps>
    </section>
  );
}
