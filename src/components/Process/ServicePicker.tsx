'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { Picture } from '@/components/Picture/Picture';
import { Reveal, RevealItem } from '@/components/Reveal/Reveal';
import type { ProcessStep } from '@/content/process';
import { SERVICES } from '@/lib/motion';
import { fadePhotos } from './fadePhotos';
import styles from './Process.module.css';
import { switchText } from './switchText';

/**
 * The photo, the names and the text. One service is always chosen, the first to begin with.
 * Everything keeps its size and place: the photos lie over one another, and so do the texts, so
 * the longest one decides the room.
 */
export function ServicePicker({ services }: { services: ProcessStep[] }) {
  const root = useRef<HTMLDivElement>(null);
  const [chosen, setChosen] = useState(0);
  /** Turns the text to the choice at once, and changes the photo once it has stood for `wait` ms. */
  const change = useRef<(index: number, wait?: number) => void>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const photos = fadePhotos([...el.querySelectorAll<HTMLElement>('[data-service-photo]')]);
    const text = switchText([...el.querySelectorAll<HTMLElement>('[data-service-text]')]);
    let waiting = 0;
    let shown = 0;
    change.current = (index, wait = 0) => {
      text.show(index);
      window.clearTimeout(waiting);
      waiting = window.setTimeout(() => {
        if (index === shown) return;
        shown = index;
        photos.show(index);
      }, wait);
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
      window.clearTimeout(waiting);
      photos.stop();
      text.stop();
      change.current = null;
    };
  }, []);

  const choose = (index: number, wait?: number) => {
    setChosen(index);
    change.current?.(index, wait);
  };

  // The name under the mouse, whether the hand moves or the page scrolls under it (the owner,
  // 2026-12-31: "it should work while scrolling"). The browser itself only looks again once a
  // scroll is over, so it is looked up here as the page moves.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const names = [...el.querySelectorAll('button')];
    let mouse: { x: number; y: number } | null = null;
    let under = -1;

    const look = (target: Element | null) => {
      const index = names.findIndex((name) => name.contains(target));
      if (index === under) return;
      under = index;
      // Moving through the names with the keyboard scrolls the page too: that choice stands.
      if (index < 0 || el.querySelector('button:focus-visible')) return;
      setChosen(index);
      change.current?.(index, SERVICES.rest);
    };
    const onMove = (event: PointerEvent) => {
      mouse = event.pointerType === 'mouse' ? { x: event.clientX, y: event.clientY } : null;
      if (mouse) look(event.target as Element);
    };
    const onScroll = () => {
      if (mouse && el.hasAttribute('data-live')) look(document.elementFromPoint(mouse.x, mouse.y));
    };
    const onLeave = () => {
      mouse = null;
      under = -1;
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
      document.documentElement.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  // The order of a phone, top to bottom: choose a name, and what changes is under it.
  return (
    <div ref={root} className={styles.root}>
      <Reveal className={styles.picker} data-reveal-pack="">
        <div className={styles.list}>
          <ul className={styles.names}>
            {services.map(({ title }, index) => (
              <li key={title}>
                <RevealItem>
                  <button
                    type="button"
                    className={styles.name}
                    aria-pressed={index === chosen}
                    aria-describedby={`service-${index + 1}`}
                    onClick={() => choose(index)}
                    onFocus={(event) => {
                      if (event.currentTarget.matches(':focus-visible'))
                        choose(index, SERVICES.rest);
                    }}
                  >
                    <span className={styles.label}>{title}</span>
                  </button>
                </RevealItem>
              </li>
            ))}
          </ul>
        </div>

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
  );
}
