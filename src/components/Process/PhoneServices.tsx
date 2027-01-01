'use client';

import Image from 'next/image';
import { useEffect, useRef } from 'react';
import { Picture } from '@/components/Picture/Picture';
import { Reveal, RevealItem } from '@/components/Reveal/Reveal';
import type { ProcessStep } from '@/content/process';
import { prefersReducedMotion } from '@/lib/motion';
import styles from './PhoneServices.module.css';
import { switchText } from './switchText';

/** Which of the two previews this is (the owner compares them, 2027-01-01). */
const CARDS = true;

/** Cards: how long a photo rests before the next one slides over it, in photos scrolled. */
const REST = 0.35;

/**
 * The services on a phone held upright. One name and one text stay on the screen and roll to the
 * next service, like on a laptop, while the photos go on with the scroll: under the words, or (cards)
 * over each other.
 */
export function PhoneServices({ services }: { services: ProcessStep[] }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const all = (name: string) => [...el.querySelectorAll<HTMLElement>(`[data-phone-${name}]`)];
    const [words] = all('words');
    const photos = all('photo');
    const reels = [switchText(all('name')), switchText(all('text'))];
    const still = prefersReducedMotion();

    /** The photo nearest to the middle of the room under the words. */
    const passing = () => {
      const middle = (words.getBoundingClientRect().bottom + window.innerHeight) / 2;
      const away = photos.map((photo) => {
        const { top, bottom } = photo.getBoundingClientRect();
        return Math.abs((top + bottom) / 2 - middle);
      });
      return away.indexOf(Math.min(...away));
    };
    /** Each photo comes up over the one before it, at the speed of the finger. */
    const sliding = () => {
      const height = photos[0].offsetHeight;
      const gone = (words.getBoundingClientRect().top - el.getBoundingClientRect().top) / height;
      let front = 0;
      photos.forEach((photo, index) => {
        if (!index) return;
        const come = Math.min(1, Math.max(0, gone - REST - (index - 1) * (1 + REST)));
        const shown = still ? Math.round(come) : come;
        photo.style.setProperty('--come', shown.toFixed(3));
        photo.style.transform = `translateY(${(1 - shown) * 100}%)`;
        // The one underneath gives way a little, so the two read as two layers.
        const under = photos[index - 1].firstElementChild as HTMLElement;
        under.style.transform = `translateY(${shown * -12}%)`;
        if (come > 0.5) front = index;
      });
      return front;
    };
    const look = () => {
      if (!el.offsetHeight) return;
      const index = CARDS ? sliding() : passing();
      reels.forEach((reel) => reel.show(index));
    };

    look();
    window.addEventListener('scroll', look, { passive: true });
    window.addEventListener('resize', look);
    return () => {
      window.removeEventListener('scroll', look);
      window.removeEventListener('resize', look);
      reels.forEach((reel) => reel.stop());
    };
  }, []);

  const names = (
    <RevealItem>
      <div className={styles.reel}>
        {services.map(({ title }) => (
          <p key={title} className={styles.name} data-phone-name="">
            {title}
          </p>
        ))}
      </div>
    </RevealItem>
  );
  const texts = (
    <RevealItem follows>
      <div className={styles.reel}>
        {services.map(({ title, description }) => (
          <p key={title} className={`${styles.text} trim sans`} data-phone-text="">
            {description}
          </p>
        ))}
      </div>
    </RevealItem>
  );
  const photo = ({ picture }: ProcessStep) => (
    <Image src={picture.src} alt="" fill placeholder="blur" sizes="(max-width: 599px) 140vw, 1px" />
  );

  return (
    <div ref={root} className={`${styles.phone} ${CARDS ? styles.cards : styles.under}`}>
      <ul className="sr-only">
        {services.map(({ title, description }) => (
          <li key={title}>
            <h3>{title}</h3>
            <p>{description}</p>
          </li>
        ))}
      </ul>
      {CARDS ? (
        <Reveal className={styles.words} data-phone-words="" data-reveal-pack="" aria-hidden>
          {names}
          <Picture className={styles.frame}>
            {services.map((service) => (
              <div key={service.title} className={styles.card} data-phone-photo="">
                <div className={styles.inner}>{photo(service)}</div>
              </div>
            ))}
          </Picture>
          {texts}
        </Reveal>
      ) : (
        <>
          <Reveal className={styles.words} data-phone-words="" aria-hidden>
            {names}
            {texts}
          </Reveal>
          <div className={styles.photos} aria-hidden>
            {services.map((service) => (
              <Picture key={service.title} className={styles.photo} data-phone-photo="">
                {photo(service)}
              </Picture>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
