'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { Picture } from '@/components/Picture/Picture';
import { glideTo } from '@/components/providers/SmoothScrollProvider';
import { Reveal, RevealItem } from '@/components/Reveal/Reveal';
import type { ProcessStep } from '@/content/process';
import { PhoneServices } from './PhoneServices';
import styles from './Process.module.css';
import { switchText } from './switchText';

/**
 * The photos, one under the other. On a laptop the names and one text stay beside them while they
 * pass (`.side`), and say which is in the middle of the screen. On smaller screens each photo has
 * its own name and text with it, and nothing stays. The two are never shown together.
 */
export function Services({ services }: { services: ProcessStep[] }) {
  const root = useRef<HTMLDivElement>(null);
  const [chosen, setChosen] = useState(0);
  /** Slides to a service, and shows it at once: what is passed on the way is skipped. */
  const go = useRef<(index: number) => void>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const side = el.querySelector<HTMLElement>('[data-services-side]')!;
    const photos = [...el.querySelectorAll<HTMLElement>('[data-service-photo]')];
    const text = switchText([...side.querySelectorAll<HTMLElement>('[data-service-text]')]);
    let near = false;
    let going = false;

    const show = (index: number) => {
      setChosen(index);
      text.show(index);
    };
    /** The photo nearest to the middle of the screen is the one the words are about. */
    const look = () => {
      if (!near || !side.offsetHeight) return;
      /** How far under the middle each photo is, in photos. */
      const under = photos.map((photo) => {
        const { top, bottom, height } = photo.getBoundingClientRect();
        return (top + bottom - window.innerHeight) / 2 / height;
      });
      // A photo on its way in is soft, and sharp by the time the words are about it. The first has
      // the words from the start; the last is sharp all along (the owner, 2027-01-01).
      photos.slice(1, -1).forEach((photo, index) => {
        const soft = Math.min(1, Math.max(0, (under[index + 1] - 0.5) / 0.5)).toFixed(2);
        if (photo.style.getPropertyValue('--soft-focus') !== soft)
          photo.style.setProperty('--soft-focus', soft);
      });
      if (going) return;
      const away = under.map(Math.abs);
      show(away.indexOf(Math.min(...away)));
    };
    const takeOver = () => {
      going = false;
      look();
    };
    go.current = (index) => {
      going = true;
      show(index);
      glideTo(photos[index], takeOver, { middle: true });
    };

    const nearby = new IntersectionObserver(([entry]) => {
      near = entry.isIntersecting;
      look();
    });
    nearby.observe(el);
    window.addEventListener('scroll', look, { passive: true });
    window.addEventListener('resize', look);
    // The visitor scrolls on before the slide is over: the scroll decides again.
    window.addEventListener('wheel', takeOver, { passive: true });
    window.addEventListener('touchmove', takeOver, { passive: true });
    return () => {
      nearby.disconnect();
      window.removeEventListener('scroll', look);
      window.removeEventListener('resize', look);
      window.removeEventListener('wheel', takeOver);
      window.removeEventListener('touchmove', takeOver);
      text.stop();
      go.current = null;
    };
  }, []);

  return (
    <div ref={root} className={styles.root}>
      <PhoneServices services={services} />
      <div className={styles.services} data-reveal-pack="">
        <div className={styles.track}>
          <Reveal className={styles.side} data-services-side="">
            <div className={styles.list}>
              <ul className={styles.names}>
                {services.map(({ title }, index) => (
                  <li key={title}>
                    <RevealItem>
                      <button
                        type="button"
                        className={styles.choice}
                        aria-current={index === chosen}
                        aria-describedby={`service-${index + 1}`}
                        onClick={() => go.current?.(index)}
                      >
                        <span className={styles.label}>{title}</span>
                      </button>
                    </RevealItem>
                  </li>
                ))}
              </ul>
            </div>
            <RevealItem className={styles.about} follows>
              <div className={styles.texts}>
                {services.map(({ title, description }, index) => (
                  <p
                    key={title}
                    id={`service-${index + 1}`}
                    className={`${styles.text} trim sans`}
                    data-service-text=""
                  >
                    {description}
                  </p>
                ))}
              </div>
            </RevealItem>
          </Reveal>
        </div>

        <ol className={styles.photos}>
          {services.map(({ title, description, picture }) => (
            <Reveal as="li" key={title} className={styles.service} data-reveal-pack="">
              <RevealItem className={styles.name}>
                <h3 className={`${styles.title} trim`}>{title}</h3>
              </RevealItem>
              <Picture className={styles.photo} data-service-photo="">
                <Image
                  src={picture.src}
                  alt={picture.alt}
                  fill
                  placeholder="blur"
                  sizes="(max-width: 599px) 100vw, 50vw"
                />
              </Picture>
              <RevealItem className={styles.description} follows>
                <p className={`${styles.text} trim sans`}>{description}</p>
              </RevealItem>
            </Reveal>
          ))}
        </ol>
      </div>
    </div>
  );
}
