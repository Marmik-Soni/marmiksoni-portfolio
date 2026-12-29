import type { Metadata } from 'next';
import './globals.css';
import { FluidScaleProvider } from '@/components/providers/FluidScaleProvider';
import { ThemeProvider } from '@/components/providers/ThemeProvider';
import { SmoothScrollProvider } from '@/components/providers/SmoothScrollProvider';
import { Navbar } from '@/components/Navbar/Navbar';
import { PageTransitionProvider } from '@/components/PageTransition/PageTransition';
import { fluidScale } from '@/lib/fluidScale';
import { Analytics } from '@vercel/analytics/react';

export const metadata: Metadata = {
  title: 'Marmik Soni — Portfolio',
  description: 'Personal portfolio of Marmik Soni',
};
export const viewport = {
  width: 'device-width',
  initialScale: 1,
};

// Runs before the page is first drawn. The curve is `fluidScale` itself, its source
// inlined here, so there is one copy of it (lib/fluidScale.ts) and nothing to keep in sync.
const initScript = `
  (function() {
    var root = document.documentElement;
    // Marks that JS runs. Pre-animation hidden states in CSS are scoped to
    // html.js, so without JS (crawlers, blocked scripts) content stays visible.
    root.classList.add('js');
    // What the visitor chose, or else what their system is set to (ThemeProvider follows it).
    var theme = null;
    try { theme = window.localStorage.getItem('theme'); } catch (e) {}
    if (theme !== 'light' && theme !== 'dark') {
      theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    root.setAttribute('data-theme', theme);
    try {
      var fluidScale = ${fluidScale.toString()};
      root.style.setProperty('--p', fluidScale(root.clientWidth || window.innerWidth).toFixed(4));
    } catch (e) {}
  })();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link
          rel="preload"
          href="/fonts/Trap-Regular.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/fonts/Trap-Medium.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        {/* Satoshi sets every lede, description, caption and label, and the first screen
            has them: without these it arrived after the first layout and all of that text
            moved when it did. All four faces are on the critical path. */}
        <link
          rel="preload"
          href="/fonts/Satoshi-Regular.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/fonts/Satoshi-Medium.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <script id="fluid-scale-init" dangerouslySetInnerHTML={{ __html: initScript }} />
      </head>
      <body>
        <SmoothScrollProvider>
          <ThemeProvider>
            <FluidScaleProvider>
              <PageTransitionProvider>
                {/* The navbar lives here so it stays mounted across pages. */}
                <div className="page">
                  <Navbar />
                  {children}
                </div>
              </PageTransitionProvider>
            </FluidScaleProvider>
          </ThemeProvider>
        </SmoothScrollProvider>
        <Analytics />
      </body>
    </html>
  );
}
