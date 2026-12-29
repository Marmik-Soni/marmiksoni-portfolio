import { defineConfig, devices } from '@playwright/test';

const PORT = 3100;

/** The unit tests alone need no server (`pnpm test:unit`). */
const unitOnly = process.argv.includes('--project=unit');

/**
 * One runner for both kinds of test, so there is one dependency:
 *   unit      rules in plain TypeScript. No browser, no server.
 *   browser   pages of the production build (`pnpm build` first).
 */
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  // No retries: text that moves once in a while is still text that moves.
  retries: 0,
  // The browser tests watch animations, so they are not packed onto a small CI machine.
  workers: 2,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { baseURL: `http://localhost:${PORT}` },
  projects: [
    { name: 'unit', testDir: './tests/unit' },
    { name: 'browser', testDir: './tests/browser', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: unitOnly
    ? undefined
    : {
        command: `pnpm exec next start --port ${PORT}`,
        url: `http://localhost:${PORT}`,
        // Never a server that is already running: it could have a real email key.
        reuseExistingServer: false,
        // Set but empty, which wins over .env.local: no test can send an email.
        env: { RESEND_API_KEY: '' },
      },
});
