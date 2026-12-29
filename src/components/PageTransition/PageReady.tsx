'use client';

import { use } from 'react';
import { usePathname } from 'next/navigation';
import { gateFor } from '@/lib/pageGate';

/**
 * The last thing in every page: it tells the page transition that the page is loaded, and
 * holds it back until the transition is ready to show it (`lib/pageGate.ts`). A page without
 * it still opens, only without the animation.
 */
export function PageReady() {
  const gate = gateFor(usePathname());
  if (gate) {
    gate.reached();
    use(gate.promise);
  }
  return null;
}
