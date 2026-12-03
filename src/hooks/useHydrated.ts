'use client';

import { useSyncExternalStore } from 'react';

const noopSubscribe = () => () => {};

/**
 * True on the client, false during SSR and hydration. Lets a component render a
 * placeholder (or nothing, for things that need `document`) until the browser
 * is known, without setState in an effect.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
}
