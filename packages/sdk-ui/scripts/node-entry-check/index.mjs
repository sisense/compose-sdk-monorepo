#!/usr/bin/env node
// @ts-check

/**
 * Loads the built Node-safe entries of the package (ESM and CJS) in plain Node with React
 * forbidden: `@sisense/sdk-ui/analytics-composer/node`, whose `getWidgetMetadata()` must give the
 * frozen, serializable list of built-in widget types, and `@sisense/sdk-ui/widget-schemas`, whose
 * schemas must load for every one of those types. Fails when an entry reaches React, statically or
 * at run time, or when what it returns is not what its contract promises.
 *
 * Run after a build, from packages/sdk-ui: `yarn node-entry-check`.
 */
import assert from 'node:assert/strict';
import console from 'node:console';
import { existsSync, readFileSync } from 'node:fs';
import Module, { createRequire, register } from 'node:module';
import { dirname, relative, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { isReactSpecifier } from './react-specifier.mjs';

const PACKAGE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const ESM_ENTRY = resolve(PACKAGE_ROOT, 'dist/analytics-composer/node.js');
const CJS_ENTRY = resolve(PACKAGE_ROOT, 'dist/analytics-composer/node.cjs');
const SCHEMAS_ESM_ENTRY = resolve(PACKAGE_ROOT, 'dist/widget-schemas.js');
const SCHEMAS_CJS_ENTRY = resolve(PACKAGE_ROOT, 'dist/widget-schemas.cjs');

/** Matches the static imports, re-exports and requires of a built chunk. */
const IMPORT_PATTERNS = [
  /^(?:import|export)\s*(?:\{[^}]*\}|\*(?:\s*as\s+[\w$]+)?|[\w$]+(?:\s*,\s*(?:\{[^}]*\}|\*\s*as\s+[\w$]+))?)?\s*(?:from\s*)?["']([^"']+)["']/gm,
  /\bimport\(\s*["']([^"']+)["']\s*\)/g,
  /\brequire\(\s*["']([^"']+)["']\s*\)/g,
];

/**
 * Follows the relative imports of a built file and returns every bare specifier it reaches, with the
 * chain of files that leads to it.
 *
 * @param {string} entry - Absolute path of the built entry.
 * @returns {Map<string, string[]>} Bare specifier → import chain.
 */
const collectBareImports = (entry) => {
  /** @type {Map<string, string[]>} */
  const bare = new Map();
  const seen = new Set();
  /** @param {string} file @param {string[]} chain */
  const visit = (file, chain) => {
    if (seen.has(file)) return;
    seen.add(file);
    const source = readFileSync(file, 'utf8');
    const nextChain = [...chain, relative(PACKAGE_ROOT, file)];
    IMPORT_PATTERNS.flatMap((pattern) => [...source.matchAll(pattern)]).forEach(([, specifier]) => {
      if (specifier.startsWith('.')) {
        visit(resolve(dirname(file), specifier), nextChain);
      } else if (!bare.has(specifier)) {
        bare.set(specifier, nextChain);
      }
    });
  };
  visit(entry, []);
  return bare;
};

/**
 * Tells whether a value and every object or array it reaches are frozen.
 *
 * @param {unknown} value - The value to check.
 * @returns {boolean} `true` when nothing reachable from the value can be changed.
 */
const isDeepFrozen = (value) =>
  value === null ||
  typeof value !== 'object' ||
  (Object.isFrozen(value) && Object.values(value).every(isDeepFrozen));

/**
 * Checks the result of `getWidgetMetadata()` from one entry format. The exact key list is the unit
 * tests' job, which derive it from `BUILT_IN_WIDGETS`; this check keeps no list of its own.
 *
 * @param {string} format - `ESM` or `CJS`, for messages.
 * @param {{ getWidgetMetadata?: unknown }} entry - The loaded entry module.
 * @returns {readonly { key: string }[]} The metadata, to compare the two formats.
 */
const checkMetadata = (format, entry) => {
  assert.equal(typeof entry.getWidgetMetadata, 'function', `${format}: getWidgetMetadata export`);
  const getWidgetMetadata = /** @type {() => readonly { key: string }[]} */ (
    entry.getWidgetMetadata
  );
  const metadata = getWidgetMetadata();
  const keys = metadata.map(({ key }) => key);
  assert.ok(metadata.length > 0, `${format}: lists the built-in widget types`);
  assert.equal(new Set(keys).size, keys.length, `${format}: unique keys`);
  assert.ok(isDeepFrozen(metadata), `${format}: deeply frozen metadata`);
  assert.equal(getWidgetMetadata(), metadata, `${format}: same array on every call`);
  assert.deepEqual(JSON.parse(JSON.stringify(metadata)), metadata, `${format}: plain data`);
  console.log(`${format}: getWidgetMetadata() returned ${metadata.length} frozen entries.`);
  return metadata;
};

/** Makes CommonJS `require` of React fail, like the ESM hooks do for `import`. */
const forbidReactInRequire = () => {
  const moduleInternals = /** @type {{ _resolveFilename: Function }} */ (
    /** @type {unknown} */ (Module)
  );
  const resolveFilename = moduleInternals._resolveFilename;
  moduleInternals._resolveFilename = function resolveWithoutReact(
    /** @type {string} */ request,
    /** @type {{ filename?: string } | undefined} */ parent,
    /** @type {unknown[]} */ ...rest
  ) {
    if (isReactSpecifier(request)) {
      throw new Error(
        `analytics-composer/node must not load React: '${request}' required from ${
          parent?.filename ?? 'the entry'
        }`,
      );
    }
    return resolveFilename.call(this, request, parent, ...rest);
  };
};

/**
 * Checks the `widget-schemas` entry of one format: every built-in widget type has a style schema,
 * an unknown key has none, and every type's data options schema is an object schema.
 *
 * @param {string} format - `ESM` or `CJS`, for messages.
 * @param {Record<string, unknown>} entry - The loaded entry module.
 * @param {readonly { key: string }[]} metadata - The metadata the node entry returned.
 * @returns {Promise<void>} Resolves when the entry keeps its contract.
 */
const checkWidgetSchemas = async (format, entry, metadata) => {
  const loadStyleOptionsJsonSchema = /** @type {(key: string) => Promise<unknown>} */ (
    entry.loadStyleOptionsJsonSchema
  );
  const getDataOptionsJsonSchema = /** @type {(widget: unknown) => unknown} */ (
    entry.getDataOptionsJsonSchema
  );
  assert.equal(
    typeof loadStyleOptionsJsonSchema,
    'function',
    `${format}: loadStyleOptionsJsonSchema export`,
  );
  assert.equal(
    typeof getDataOptionsJsonSchema,
    'function',
    `${format}: getDataOptionsJsonSchema export`,
  );

  const styleSchemas = await Promise.all(
    metadata.map(async ({ key }) => [key, await loadStyleOptionsJsonSchema(key)]),
  );
  styleSchemas.forEach(([key, schema]) => {
    assert.equal(typeof schema, 'object', `${format}: style schema of '${key}'`);
    assert.notEqual(schema, null, `${format}: style schema of '${key}' is not null`);
  });
  assert.equal(
    await loadStyleOptionsJsonSchema('no-such-widget-type'),
    undefined,
    `${format}: unknown key has no style schema`,
  );
  metadata.forEach((widget) => {
    const schema = /** @type {{ type?: unknown }} */ (getDataOptionsJsonSchema(widget));
    assert.equal(schema?.type, 'object', `${format}: data options schema of '${widget.key}'`);
  });
  console.log(`${format}: widget-schemas served ${styleSchemas.length} style schemas.`);
};

const main = async () => {
  [ESM_ENTRY, CJS_ENTRY, SCHEMAS_ESM_ENTRY, SCHEMAS_CJS_ENTRY].forEach((file) =>
    assert.ok(existsSync(file), `${relative(PACKAGE_ROOT, file)} is missing: build sdk-ui first`),
  );

  [ESM_ENTRY, CJS_ENTRY, SCHEMAS_ESM_ENTRY, SCHEMAS_CJS_ENTRY].forEach((file) => {
    const reactImports = [...collectBareImports(file)].filter(([specifier]) =>
      isReactSpecifier(specifier),
    );
    assert.deepEqual(
      reactImports.map(([specifier, chain]) => `${specifier} via ${chain.join(' -> ')}`),
      [],
      `${relative(PACKAGE_ROOT, file)} reaches React`,
    );
  });
  console.log('Static import graphs of the ESM and CJS entries reach no React.');

  register('./react-guard-hooks.mjs', import.meta.url);
  forbidReactInRequire();

  const esmMetadata = checkMetadata('ESM', await import(pathToFileURL(ESM_ENTRY).href));
  const cjsMetadata = checkMetadata('CJS', createRequire(import.meta.url)(CJS_ENTRY));
  assert.deepEqual(cjsMetadata, esmMetadata, 'ESM and CJS entries return the same metadata');
  console.log('analytics-composer/node loads in Node without React.');

  await checkWidgetSchemas('ESM', await import(pathToFileURL(SCHEMAS_ESM_ENTRY).href), esmMetadata);
  await checkWidgetSchemas('CJS', createRequire(import.meta.url)(SCHEMAS_CJS_ENTRY), cjsMetadata);
  console.log('widget-schemas loads in Node without React.');
};

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
