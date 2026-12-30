import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  build: { rolldownOptions: { input: ['index.html', 'jar-ideas.html'] } },
  plugins: [react()],
  test: { include: ['src/**/*.test.ts'] },
});
