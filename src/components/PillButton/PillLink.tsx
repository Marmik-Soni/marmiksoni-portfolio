'use client';

import type { ReactNode } from 'react';
import { TransitionLink } from '@/components/PageTransition/PageTransition';
import { useMagnetic } from '@/hooks/useMagnetic';
import { MAGNET } from '@/lib/motion';
import pill from './pill.module.css';

/**
 * A pill that is a link and leans toward the mouse, the same as the footer's
 * "Let's talk" (strong pull, no reveal of its own: a masked reveal would clip
 * the button as it comes up, and the pull as it leans).
 */
export function PillLink({ href, children }: { href: string; children: ReactNode }) {
  const ref = useMagnetic(MAGNET.strong);

  return (
    <TransitionLink ref={ref} href={href} className={pill.pill} settle>
      {children}
    </TransitionLink>
  );
}
