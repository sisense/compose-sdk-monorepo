import { mergeConfig, ViteUserConfig } from 'vitest/config';

import baseConfig from '../../vitest.config.js';
import { buildInfoDefine } from './build-info';

const config: ViteUserConfig = {
  // The same values as the build (see vite.config.ts).
  define: buildInfoDefine(),
  esbuild: {
    jsx: 'automatic',
    jsxImportSource: 'react',
  },
  resolve: {
    // One copy of React and of Compose SDK, as in an application: the workspace `sdk-ui` and the root
    // of the workspace keep React 19 for the other packages, and the Assistant must read the host's
    // Sisense context.
    dedupe: [
      'react',
      'react-dom',
      '@sisense/sdk-ui',
      '@sisense/sdk-data',
      '@sisense/sdk-rest-client',
    ],
  },
  test: {
    environment: 'jsdom',
    // Node, not Vite, loads the workspace Compose SDK builds, as it loads the implementation package:
    // both then share one module instance of `sdk-ui`, so the implementation reads the Sisense
    // context of the tests' `SisenseContextProvider` (a second instance has its own React contexts,
    // and the implementation would wait for an app that never comes).
    server: { deps: { external: [/\/packages\/sdk-[a-z-]+\/dist\//] } },
    // `use-facade-react.ts` makes every module, the natively loaded dependencies included, use the
    // facade's copy of React (see that file).
    setupFiles: [
      './src/__test-helpers__/use-facade-react.ts',
      './src/__test-helpers__/setup-vitest.ts',
    ],
    coverage: {
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/__test-helpers__/**'],
    },
  },
};

export default mergeConfig(baseConfig, config);
