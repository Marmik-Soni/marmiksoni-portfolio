'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { Picture } from '@/components/Picture/Picture';
import { Reveal, RevealItem } from '@/components/Reveal/Reveal';
import type { ProcessStep } from '@/content/process';
import { SERVICES } from '@/lib/motion';
import styles from './Process.module.css';
import { slidePhotos } from './slidePhotos';
import { switchText } from './switchText';

/**
 * The photo, the names and the text. One service is always chosen, the first to begin with.
 * Everything keeps its size and place: the photos lie over one another, and so do the texts, so
 * the longest one decides the room.
 */
export function ServicePicker({ services }: { services: ProcessStep[] }) {
  const root = useRef<HTMLDivElement>(null);
  const [chosen, setChosen] = useState(0);
  const moves = useRef<{ choose: (index: number) => void }>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const photos = slidePhotos([...el.querySelectorAll<HTMLElement>('[data-service-photo]')]);
    const text = switchText([...el.querySelectorAll<HTMLElement>('[data-service-text]')]);
    moves.current = {
      choose: (index) => {
        photos.choose(index);
        text.choose(index);
      },
    };

    // Near the screen: the other photos are loaded and unpacked before they are needed.
    const near = new IntersectionObserver(
      ([entry]) => {
        el.toggleAttribute('data-live', entry.isIntersecting);
        if (!entry.isIntersecting) return;
        el.querySelectorAll('img').forEach((img) => {
          img.loading = 'eager';
          img.decode().catch(() => {});
        });
      },
      { rootMargin: '60% 0%' }
    );
    near.observe(el);

    return () => {
      near.disconnect();
      photos.stop();
      text.stop();
      moves.current = null;
    };
  }, []);

  const resting = useRef(0);
  useEffect(() => () => window.clearTimeout(resting.current), []);
  const choose = (index: number, wait = 0) => {
    setChosen(index);
    window.clearTimeout(resting.current);
    if (wait) resting.current = window.setTimeout(() => moves.current?.choose(index), wait);
    else moves.current?.choose(index);
  };

  // Only a hand moving the mouse counts: when the page scrolls under a still one, the browser
  // reports a move too, from the very same place.
  const mouse = useRef({ x: -1, y: -1, scrolledAt: -Infinity });
  useEffect(() => {
    const onScroll = (event: Event) => {
      mouse.current.scrolledAt = event.timeStamp;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  const onMove = (event: React.PointerEvent, index: number) => {
    if (event.pointerType !== 'mouse') return;
    const last = mouse.current;
    if (event.clientX === last.x && event.clientY === last.y) return;
    last.x = event.clientX;
    last.y = event.clientY;
    if (event.timeStamp - last.scrolledAt < SERVICES.afterScroll) return;
    if (index !== chosen) choose(index, SERVICES.rest);
  };

  return (
    <div ref={root} className={styles.picker}>
      <Picture className={styles.photo}>
        {services.map(({ title, picture }, index) => (
          <div
            key={title}
            className={styles.layer}
            data-service-photo=""
            aria-hidden={index !== chosen}
          >
            <Image
              src={picture.src}
              alt={picture.alt}
              fill
              placeholder="blur"
              sizes="(max-width: 1023px) 100vw, 60vw"
            />
          </div>
        ))}
      </Picture>

      <Reveal className={styles.words}>
        <ul className={styles.names}>
          {services.map(({ title }, index) => (
            <li key={title}>
              <RevealItem>
                <button
                  type="button"
                  className={styles.name}
                  aria-pressed={index === chosen}
                  aria-describedby={`service-${index + 1}`}
                  onPointerMove={(event) => onMove(event, index)}
                  onClick={() => choose(index)}
                  onFocus={(event) => {
                    if (event.currentTarget.matches(':focus-visible')) choose(index);
                  }}
                >
                  <span className={styles.label}>{title}</span>
                </button>
              </RevealItem>
            </li>
          ))}
        </ul>
        <RevealItem className={styles.about}>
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
  );
}
