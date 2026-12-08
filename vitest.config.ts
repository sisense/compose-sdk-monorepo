import type { ViteUserConfig } from 'vitest/config';

const config: ViteUserConfig = {
  test: {
    pool: 'forks', // https://github.com/vitest-dev/vitest/issues/3077
    globals: true,
    environment: 'node',
    // Vitest 4 only skips node_modules and .git by default; builds leave compiled tests in dist/.
    exclude: ['**/node_modules/**', '**/.git/**', '**/dist/**'],
    coverage: {
      provider: 'istanbul',
      // Also reports files no test loads, as `all: true` did before Vitest 4.
      include: ['src/**/*.{js,cjs,mjs,ts,mts,tsx,jsx,vue}'],
      exclude: ['src/__test-helpers__', 'src/**/__mocks__/**', 'src/**/*.test.ts'],
    },
  },
};

export default config;
