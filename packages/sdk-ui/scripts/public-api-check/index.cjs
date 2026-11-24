#!/usr/bin/env node
// @ts-check

const { validatePublicApiEntries } = require('./validate-public-api-entries.cjs');

/**
 * Tier barrel files: named exports only, each tagged with the barrel's tag.
 * Paths are relative to packages/sdk-ui root.
 * @type {readonly { entry: string; requiredTag: string; }[]}
 */
const PUBLIC_API_ENTRIES = [
  {
    entry: 'src/public-api/public.ts',
    requiredTag: '@public',
  },
  {
    entry: 'src/public-api/beta.ts',
    requiredTag: '@beta',
  },
  {
    entry: 'src/public-api/alpha.ts',
    requiredTag: '@alpha',
  },
  // `internal` module gateway (src/modules/internal) — the `@internal` tier.
  {
    entry: 'src/modules/internal/public-api/internal.ts',
    requiredTag: '@internal',
  },
  // `sisense-internal` module gateway (src/modules/sisense-internal) — the `@sisenseInternal` tier.
  {
    entry: 'src/modules/sisense-internal/public-api/sisense-internal.ts',
    requiredTag: '@sisenseInternal',
  },
  // `query` module gateway (src/modules/query/public-api) — validated the same way as root.
  {
    entry: 'src/modules/query/public-api/public.ts',
    requiredTag: '@public',
  },
  {
    entry: 'src/modules/query/public-api/beta.ts',
    requiredTag: '@beta',
  },
  {
    entry: 'src/modules/query/public-api/alpha.ts',
    requiredTag: '@alpha',
  },
  {
    entry: 'src/modules/query/public-api/internal.ts',
    requiredTag: '@internal',
  },
];

/**
 * Every `exports` key of package.json with the release tier its declarations carry:
 * `maturity` entries need exactly one of `@public`, `@beta`, `@alpha`; the other tiers need
 * their audience tag. `source: null` marks entries without TypeScript declarations.
 * @type {Record<string, import('./validate-entry-tags.cjs').PackageEntry>}
 */
const PACKAGE_ENTRIES = {
  '.': { source: 'src/index.ts', tier: 'maturity' },
  './query': { source: 'src/modules/query/index.ts', tier: 'maturity' },
  // shortcut: `./ai` still serves `@internal` APIs, until they move to an `./ai/internal` entry
  './ai': { source: 'src/modules/ai/index.ts', tier: 'maturity', allowInternal: true },
  './analytics-composer': {
    source: 'src/modules/analytics-composer/index.ts',
    tier: '@sisenseInternal',
  },
  './analytics-composer/node': {
    source: 'src/modules/analytics-composer/index-node.ts',
    tier: '@sisenseInternal',
  },
  './internal': { source: 'src/modules/internal/index.ts', tier: '@internal' },
  './sisense-internal': {
    source: 'src/modules/sisense-internal/index.ts',
    tier: '@sisenseInternal',
  },
  './widget-schemas': {
    source: 'src/modules/widget-schemas/index.ts',
    tier: '@sisenseInternal',
  },
  './translations/*': { source: null },
};

if (require.main === module) {
  validatePublicApiEntries(PUBLIC_API_ENTRIES, PACKAGE_ENTRIES);
}

module.exports = { PACKAGE_ENTRIES };
