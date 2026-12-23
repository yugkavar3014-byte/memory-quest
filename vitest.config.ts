import { configDefaults, defineConfig } from 'vitest/config';

// The cloud tests need the practice servers, so `npm test` leaves them out.
export default defineConfig({
  test: process.env.CLOUD ? { include: ['tests/cloud/**/*.test.ts'], testTimeout: 20_000 } : { exclude: [...configDefaults.exclude, 'tests/cloud/**'] },
});
