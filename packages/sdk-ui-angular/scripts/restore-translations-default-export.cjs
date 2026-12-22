// @ts-check

// The Angular compiler bundles every entry through a generated `export * from './index'`, which
// drops a default export, and ng-packagr has no option to skip it. So the built `translations/*`
// entries come out with no export at all. This rewrites each of them to re-export the default of
// `@sisense/sdk-ui-preact/translations/<locale>`, as `src/translations/<locale>/index.ts` says.
// Run after `ng build`; `yarn public-api-check` checks the result. `ng build --watch` skips it,
// so a watch build ships these entries without a default export.

const console = require('console');
const fs = require('fs');
const path = require('path');
const process = require('process');

const dist = path.join(process.cwd(), 'dist');
const PREFIX = 'sisense-sdk-ui-angular-translations-';

const locales = fs.readdirSync(path.join(dist, 'translations'));
if (locales.length === 0) throw new Error('No translations entries found in dist/translations');

locales.forEach((locale) => {
  const file = path.join(dist, 'fesm2022', `${PREFIX}${locale}.mjs`);
  if (!fs.existsSync(file)) throw new Error(`Missing built translations entry: ${file}`);
  const source = `'@sisense/sdk-ui-preact/translations/${locale}'`;
  const restored = `export { default } from ${source};`;
  const code = fs
    .readFileSync(file, 'utf8')
    .replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '')
    .trim();
  // only the shape the bundle index gives today (or an earlier run's output) is safe to replace
  if (code !== `import ${source};` && code !== restored) {
    throw new Error(`Unexpected built translations entry, not rewriting it: ${file}\n${code}`);
  }
  fs.writeFileSync(file, `${restored}\n`);
  // the map described the replaced bundle
  fs.rmSync(`${file}.map`, { force: true });
});

console.log(`Restored the default export of ${locales.length} translations entries.`);
