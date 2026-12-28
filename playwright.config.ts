import { defineConfig } from '@playwright/test';

const touch = { hasTouch: true, isMobile: true };

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  workers: 4,
  timeout: 20_000,
  use: { baseURL: 'http://localhost:4173', actionTimeout: 4_000 },
  webServer: [
    {
      command: 'npm run build && npm run preview -- --port 4173 --strictPort',
      url: 'http://localhost:4173',
      env: { VITE_API_URL: 'http://localhost:4174' },
      reuseExistingServer: true,
    },
    {
      // The server with its fake reader, and no prices from an earlier run
      command: 'cd server && bun install --frozen-lockfile && DATA=$(mktemp -d) bun start',
      url: 'http://localhost:4174/health',
      env: { READER: 'fake', CODES: 'test', PORT: '4174', NAMES_PORT: '4175', PER_CODE: '100000', PER_DAY: '100000' },
      reuseExistingServer: true,
    },
  ],
  projects: [
    { name: 'phone', use: { ...touch, viewport: { width: 390, height: 844 } } },
    { name: 'small phone', use: { ...touch, viewport: { width: 320, height: 568 } } },
  ],
});
