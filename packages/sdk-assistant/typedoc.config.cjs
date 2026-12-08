// TypeDoc config for the package
const baseConfig = require('../../typedoc.package.config.cjs');
/** @type {import('typedoc').TypeDocOptionValues} */
module.exports = {
  ...baseConfig,
  entryPoints: ['src/index.ts'],
  // The public types are declared in @sisense/sdk-assistant-internal and re-exported by name, so
  // that package is not external: with the default pattern (`**/node_modules/**`) and
  // `excludeExternals`, its types would be dropped from the reference. Its own dependencies stay
  // external.
  externalPattern: [
    '**/node_modules/!(@sisense)/**',
    '**/node_modules/@sisense/!(sdk-assistant-internal)/**',
    '**/node_modules/@sisense/sdk-assistant-internal/node_modules/**',
  ],
};
