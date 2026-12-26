import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.ts'],
    // jsdom: several units under test touch browser globals (localStorage
    // in session.ts, Pinia stores that components would mount in a real
    // browser) — Node alone doesn't have those.
    environment: 'jsdom',
  },
});
