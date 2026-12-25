import { defineConfig } from '@playwright/test';

const touch = { hasTouch: true, isMobile: true };

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  workers: 4,
  timeout: 20_000,
  use: { baseURL: 'http://localhost:4173', actionTimeout: 4_000 },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: true,
  },
  projects: [
    { name: 'phone', use: { ...touch, viewport: { width: 390, height: 844 } } },
    { name: 'small phone', use: { ...touch, viewport: { width: 320, height: 568 } } },
  ],
});
