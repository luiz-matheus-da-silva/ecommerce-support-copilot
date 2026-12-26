import { defineConfig } from 'vitest/config';

// Unit tests only (tests/unit/) — the E2E suite (tests/*.test.ts) stays on
// node:test on purpose (see README, "Tests"): it needs a real Postgres and
// a real LLM call, which doesn't belong in a fast, no-network unit run.
export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
  },
});
