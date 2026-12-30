import Image from 'next/image';
import { Picture } from '@/components/Picture/Picture';
import { Reveal, RevealItem } from '@/components/Reveal/Reveal';
import { SetParagraph } from '@/components/SetParagraph/SetParagraph';
import { aboutIntro } from '@/content/about';
import { processSteps } from '@/content/process';
import { OpenRows } from './OpenRows';
import styles from './Process.module.css';

/**
 * The services: an intro paragraph, then a list of rows with a number, a big title and the
 * description. One row is open and shows its picture; hovering, tapping or focusing another
 * opens that one instead (OpenRows, docs/FRAME_PLAN.md, "The services").
 */
export function Process() {
  return (
    <section className={styles.process} id="process" aria-label="Services">
      <h2 className="sr-only">Services</h2>
      <SetParagraph text={aboutIntro} />

      <div className={styles.measure}>
        <OpenRows>
          {processSteps.map(({ title, description, picture }, index) => {
            const image = (
              <div className={styles.zoom} data-row-picture="">
                <Image
                  src={picture.src}
                  alt={picture.alt}
                  fill
                  placeholder="blur"
                  sizes="(max-width: 768px) 100vw, (max-width: 1023px) 85vw, 50vw"
                />
              </div>
            );
            return (
              <li key={title} className={styles.item}>
                {/* Under the text, so that can be selected; a click on the text counts too. */}
                <button
                  type="button"
                  className={styles.button}
                  aria-labelledby={`service-${index + 1}`}
                  aria-expanded={index === 0}
                />
                <Reveal className={styles.row}>
                  <span className={`${styles.num} trim sans`} data-reveal="">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <h3 id={`service-${index + 1}`} className={`${styles.title} trim`} data-reveal="">
                    {title}
                  </h3>
                  <p className={`${styles.desc} trim sans`} data-reveal="">
                    {description}
                  </p>
                  <RevealItem className={styles.mark}>
                    <span className={styles.plus} aria-hidden="true" />
                  </RevealItem>
                </Reveal>
                {/* Only the first is on show as the page scrolls to it, so only it arrives. */}
                {index === 0 ? (
                  <Picture className={styles.picture}>{image}</Picture>
                ) : (
                  <div className={styles.picture}>{image}</div>
                )}
              </li>
            );
          })}
        </OpenRows>
      </div>
    </section>
  );
}
