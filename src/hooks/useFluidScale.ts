'use client';

import { useEffect } from 'react';
import { applyFluidScale } from '@/lib/fluidScale';

/**
 * Keeps `--p` right as the window is resized (`fluidScale`, lib/fluidScale.ts). The
 * first value is set before React by the script in layout.tsx, from the same function.
 */
export function useFluidScale() {
  useEffect(() => {
    applyFluidScale();

    // Once per frame at most while the window is being resized.
    let frame = 0;
    const resizeObserver = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(applyFluidScale);
    });
    resizeObserver.observe(document.documentElement);

    return () => {
      resizeObserver.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);
}
