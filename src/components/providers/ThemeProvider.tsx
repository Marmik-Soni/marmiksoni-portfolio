'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useSyncExternalStore,
  ReactNode,
} from 'react';

import { switchTheme, type Theme } from '@/lib/switchTheme';

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

// The source of truth is the `data-theme` attribute on <html>, which the
// inline init script in layout.tsx sets before hydration. React subscribes to
// it instead of mirroring it into state, so there is no setState-in-effect and
// no extra render after mount.
function readTheme(): Theme {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
  return () => observer.disconnect();
}

const DARK_SYSTEM = '(prefers-color-scheme: dark)';

/** What the visitor picked, now or on an earlier visit, or else what their system is set to. */
export function preferredTheme(): Theme {
  try {
    const stored = window.localStorage.getItem('theme');
    if (stored === 'light' || stored === 'dark') return stored;
  } catch {
    // Storage can be unavailable: then only the system counts.
  }
  return window.matchMedia(DARK_SYSTEM).matches ? 'dark' : 'light';
}

// The server cannot know the visitor's theme; hydration renders 'light' and
// React re-renders with the real value right after.
const getServerTheme = (): Theme => 'light';

export function ThemeProvider({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore(subscribe, readTheme, getServerTheme);
  // Also remembered here, for a browser that does not allow storage.
  const chosen = useRef(false);

  // Until the visitor picks a theme, the page follows their system, also when it changes
  // while the page is open (many switch by themselves in the evening).
  useEffect(() => {
    const root = document.documentElement;
    const dark = window.matchMedia(DARK_SYSTEM);
    const follow = () => {
      if (!chosen.current && preferredTheme() !== readTheme()) switchTheme(preferredTheme());
    };
    // A page that breaks while it loads is drawn again from scratch, and <html> loses what
    // the init script set.
    if (!root.hasAttribute('data-theme')) root.setAttribute('data-theme', preferredTheme());
    dark.addEventListener('change', follow);
    return () => dark.removeEventListener('change', follow);
  }, []);

  const toggleTheme = useCallback(() => {
    const next: Theme = readTheme() === 'light' ? 'dark' : 'light';
    chosen.current = true;
    switchTheme(next);
    try {
      window.localStorage.setItem('theme', next);
    } catch {
      // Storage can be unavailable (private mode, blocked cookies); the theme
      // still applies for this visit.
    }
  }, []);

  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}
