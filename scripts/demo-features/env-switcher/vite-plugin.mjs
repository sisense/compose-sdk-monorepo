/**
 * Vite plugin: injects the CSDK env-switcher into the HTML at build time.
 *
 * The implementation lives in ./env-switcher.js (single source of truth).
 * This plugin reads that file and injects it as an inline <script> before </body>
 * — no external HTTP request, works identically in dev (vite serve) and production
 * builds.
 *
 * Usage in any vite.config.ts / vite.demo.config.ts:
 *
 *   import { csdkEnvSwitcher } from '../../scripts/demo-features/env-switcher/vite-plugin.mjs';
 *
 *   export default defineConfig({
 *     plugins: [csdkEnvSwitcher(), ...],
 *   });
 *
 * To restrict to dev only (e.g. when the same config is used for a library build):
 *
 *   plugins: [{ ...csdkEnvSwitcher(), apply: 'serve' }, ...],
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = dirname(fileURLToPath(import.meta.url));

/**
 * Returns a Vite plugin that injects env-switcher.js inline before </body>.
 *
 * @returns {import('vite').Plugin}
 */
export function csdkEnvSwitcher() {
  const file = resolve(dir, 'env-switcher.js');
  let viteEnv = {};
  return {
    name: 'csdk-env-switcher',
    configResolved(config) {
      viteEnv = config.env;
    },
    // Dev server: env-switcher.js is not a module, so Vite would not reload the page when it changes.
    configureServer(server) {
      server.watcher.add(file);
      server.watcher.on('change', (changed) => {
        if (changed === file) server.ws.send({ type: 'full-reload' });
      });
    },
    transformIndexHtml: () => {
      if (viteEnv.VITE_APP_DISABLE_DEMO_BAR === 'true') return [];
      // The built-in env, so the widget can check and refresh its token. The token is in the bundle already.
      const defaultEnv = JSON.stringify({
        url: viteEnv.VITE_APP_SISENSE_URL || '',
        token: viteEnv.VITE_APP_SISENSE_TOKEN || '',
      }).replace(/</g, '\\u003c');
      return [
        {
          tag: 'script',
          attrs: {},
          // Read on every request, so the dev server never serves a stale copy.
          children: `window.__CSDK_DEMO_DEFAULT_ENV__ = ${defaultEnv};\n${readFileSync(
            file,
            'utf8',
          )}`,
          injectTo: 'body',
        },
      ];
    },
  };
}
