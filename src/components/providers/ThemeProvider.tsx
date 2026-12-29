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

type Theme = 'light' | 'dark';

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

/** Whether the visitor has picked a theme, now or on an earlier visit. */
function hasStoredTheme(): boolean {
  try {
    return window.localStorage.getItem('theme') !== null;
  } catch {
    return false;
  }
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
    const dark = window.matchMedia('(prefers-color-scheme: dark)');
    const follow = () => {
      if (chosen.current || hasStoredTheme()) return;
      document.documentElement.setAttribute('data-theme', dark.matches ? 'dark' : 'light');
    };
    dark.addEventListener('change', follow);
    return () => dark.removeEventListener('change', follow);
  }, []);

  const toggleTheme = useCallback(() => {
    const next: Theme = readTheme() === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    chosen.current = true;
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
