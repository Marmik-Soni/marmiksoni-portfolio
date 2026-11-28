'use client';

import { useSyncExternalStore } from 'react';
import { useTheme } from '@/components/providers/ThemeProvider';
import { useMagnetic } from '@/hooks/useMagnetic';
import { MAGNET } from '@/lib/motion';

interface ThemeToggleProps {
  className?: string;
}

// true on the client, false during SSR and hydration — lets us render a
// placeholder until the real theme is known, without setState in an effect.
const noopSubscribe = () => () => {};
const useHydrated = () =>
  useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );

export function ThemeToggle({ className = 'bar-theme' }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const mounted = useHydrated();
  const magneticRef = useMagnetic(MAGNET.soft);

  if (!mounted) {
    // Return a hidden placeholder of the same size to prevent layout shift or hydration errors
    return (
      <button
        ref={magneticRef}
        className={className}
        style={{ visibility: 'hidden' }}
        aria-hidden="true"
      >
        <svg width="16" height="16" />
        <span className="theme-text">Light</span>
      </button>
    );
  }

  return (
    <button ref={magneticRef} onClick={toggleTheme} className={className} aria-label="Toggle theme">
      {theme === 'light' ? (
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="5"></circle>
          <line x1="12" y1="1" x2="12" y2="3"></line>
          <line x1="12" y1="21" x2="12" y2="23"></line>
          <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
          <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
          <line x1="1" y1="12" x2="3" y2="12"></line>
          <line x1="21" y1="12" x2="23" y2="12"></line>
          <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
          <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
        </svg>
      ) : (
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
        </svg>
      )}
      <span className="theme-text">{theme.charAt(0).toUpperCase() + theme.slice(1)}</span>
    </button>
  );
}
