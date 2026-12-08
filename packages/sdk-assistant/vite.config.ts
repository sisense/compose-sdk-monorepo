import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import dts from 'vite-plugin-dts';

import { buildInfoDefine } from './build-info';

export default defineConfig({
  plugins: [
    dts({
      tsconfigPath: resolve(__dirname, 'tsconfig.json'),
      exclude: ['src/**/*.test.ts', 'src/**/*.test.tsx', 'src/__test-helpers__/**'],
    }),
  ],
  // The version of the package, the pinned implementation version and the minimum Fusion version
  // (`sisense.minFusionVersion`), read from package.json.
  define: buildInfoDefine(),
  build: {
    lib: {
      entry: {
        index: resolve(__dirname, 'src/index.ts'),
      },
      fileName: (_format, entryName) => `${entryName}.js`,
      formats: ['es'],
    },
    rollupOptions: {
      // Everything the facade imports is a dependency or a peer: nothing is bundled.
      external: ['react', 'react-dom', 'react/jsx-runtime', /^@sisense\//],
    },
    outDir: 'dist',
  },
});
