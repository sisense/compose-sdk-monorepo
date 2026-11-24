#!/usr/bin/env node
// @ts-check

/**
 * Generates the widget schemas the SDK ships, from the SDK's own TypeScript types:
 *
 * - `src/domains/widgets/built-in-widgets/<key>/style-schema.generated.ts` — draft-7 JSON Schema of
 *   each built-in type's public style options.
 * - `src/modules/widget-schemas/item-schemas.generated.ts` — the parts of the translator's chart
 *   JSON a composed data options schema is built over.
 * - `src/modules/widget-schemas/data-options-reference.generated.ts` — what each type's
 *   `*DataOptions` holds, which the agreement test compares with the manifests.
 *
 * Run from `packages/sdk-ui`:
 *
 * - `yarn widget-schemas:generate` writes the files.
 * - `yarn widget-schemas:check` fails when a written file would differ, so a stale file cannot be
 *   committed.
 */
import console from 'node:console';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { createGenerator } from 'ts-json-schema-generator';

import { collectDataOptionsReference } from './data-options-reference.mjs';
import { cleanSchema, standaloneSchema, withoutExcludedMembers } from './schema-tools.mjs';
import { collectExcludedMembers } from './tsdoc-exclusions.mjs';

const PACKAGE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const SOURCE_ROOT = resolve(PACKAGE_ROOT, 'src');
const TSCONFIG = resolve(PACKAGE_ROOT, 'tsconfig.json');
const STYLE_OPTIONS_MAP = resolve(SOURCE_ROOT, 'modules/widget-schemas/style-options-types.ts');
const DATA_OPTIONS_MAP = resolve(SOURCE_ROOT, 'modules/widget-schemas/data-options-types.ts');
const ITEM_TYPES = resolve(SOURCE_ROOT, 'modules/widget-schemas/item-schema-types.ts');
const SCHEMAS_DIR = resolve(SOURCE_ROOT, 'modules/widget-schemas');
const BUILT_IN_WIDGETS_DIR = resolve(SOURCE_ROOT, 'domains/widgets/built-in-widgets');

/**
 * The generated schema of one exported type, with every named type it reaches as a definition.
 *
 * @param {string} path - Absolute path of the file that declares the type.
 * @param {string} type - Name of the type.
 * @returns {Record<string, any>} The raw generated schema.
 */
const generate = (path, type) =>
  /** @type {Record<string, any>} */ (
    createGenerator({
      path,
      tsconfig: TSCONFIG,
      type,
      expose: 'all',
      topRef: false,
      jsDoc: 'extended',
      skipTypeCheck: true,
    }).createSchema(type)
  );

/**
 * The text of a generated TypeScript module holding one schema object per export. The module that
 * serves a schema freezes it before returning it, so the data itself is written plain.
 *
 * @param {string} summary - One sentence for the file's doc comment.
 * @param {readonly { name: string; doc: string; value: unknown }[]} exports - The exports to write.
 * @returns {string} The file text.
 */
const toModuleText = (summary, exports) =>
  [
    '/* eslint-disable */',
    '/**',
    ` * ${summary}`,
    ' *',
    ' * GENERATED FILE — do not edit. Run `yarn widget-schemas:generate` in `packages/sdk-ui`.',
    ' */',
    "import type { JsonSchema } from '@/domains/widgets/widget-metadata/types';",
    '',
    ...exports.map(
      ({ name, doc, value }) =>
        `/** ${doc} */\nexport const ${name}: JsonSchema = ${JSON.stringify(value, null, 2)};\n`,
    ),
  ].join('\n');

/**
 * Writes a file, or reports it as stale in `--check` mode.
 *
 * @param {string} path - Absolute path of the file.
 * @param {string} text - The text the generator produced.
 * @param {boolean} check - Whether to only compare.
 * @returns {boolean} `true` when the file on disk already holds the text.
 */
const writeOrCheck = (path, text, check) => {
  let current;
  try {
    current = readFileSync(path, 'utf8');
  } catch {
    current = undefined;
  }
  if (current === text) return true;
  if (!check) writeFileSync(path, text, 'utf8');
  return false;
};

const main = () => {
  const check = process.argv.includes('--check');
  const excludedMembers = collectExcludedMembers(SOURCE_ROOT);

  /** @type {{ path: string; text: string }[]} */
  const files = [];

  // Style schemas: one file per built-in widget type, beside its manifest.
  const styleSchema = cleanSchema(generate(STYLE_OPTIONS_MAP, 'StyleOptionsOf'));
  const styleDefinitions = withoutExcludedMembers(styleSchema.definitions ?? {}, excludedMembers);
  Object.entries(styleSchema.properties ?? {}).forEach(([key, property]) => {
    const name = String(property.$ref ?? '').replace('#/definitions/', '');
    if (!name || !styleDefinitions[name]) {
      throw new Error(`StyleOptionsOf['${key}'] did not generate a named definition`);
    }
    files.push({
      path: resolve(BUILT_IN_WIDGETS_DIR, key, 'style-schema.generated.ts'),
      text: toModuleText(
        `JSON Schema of the public style options of the built-in \`${key}\` widget type.`,
        [
          {
            name: 'styleOptionsSchema',
            doc: `The style options of the \`${key}\` widget type, as JSON Schema.`,
            value: standaloneSchema(name, styleDefinitions),
          },
        ],
      ),
    });
  });

  // Item schemas: the parts of the translator's chart JSON the data options schema is built over.
  const itemSchema = cleanSchema(generate(ITEM_TYPES, 'WidgetSchemaItems'));
  const itemDefinitions = withoutExcludedMembers(itemSchema.definitions ?? {}, excludedMembers);
  const itemExports = Object.entries(itemSchema.properties ?? {}).map(([key, property]) => {
    const name = String(property.$ref ?? '').replace('#/definitions/', '');
    return {
      name: `${key}Schema`,
      doc: String(property.description ?? `The \`${key}\` part of the translator's chart JSON.`),
      value: name && itemDefinitions[name] ? standaloneSchema(name, itemDefinitions) : property,
    };
  });
  files.push({
    path: resolve(SCHEMAS_DIR, 'item-schemas.generated.ts'),
    text: toModuleText(
      "JSON Schemas of the parts of the translator's chart JSON a data options schema is built over.",
      itemExports,
    ),
  });

  // Data options reference: what each type's `*DataOptions` holds.
  const reference = collectDataOptionsReference(TSCONFIG, DATA_OPTIONS_MAP);
  files.push({
    path: resolve(SCHEMAS_DIR, 'data-options-reference.generated.ts'),
    text: [
      '/* eslint-disable */',
      '/**',
      " * What each built-in widget type's data options type holds: every key, the items it takes,",
      ' * whether it holds one item or a list, and the values of a key that is a union of literals.',
      ' *',
      ' * GENERATED FILE — do not edit. Run `yarn widget-schemas:generate` in `packages/sdk-ui`.',
      ' */',
      "import type { DataOptionsReference } from './data-options-reference-types';",
      '',
      '/** The data options keys of every built-in widget type that has them. */',
      `export const DATA_OPTIONS_REFERENCE: DataOptionsReference = ${JSON.stringify(
        reference,
        null,
        2,
      )};`,
      '',
    ].join('\n'),
  });

  const stale = files.filter(({ path, text }) => !writeOrCheck(path, text, check));
  if (check && stale.length > 0) {
    console.error(
      [
        'These generated widget schema files are stale:',
        ...stale.map(({ path }) => `  ${path.replace(`${PACKAGE_ROOT}/`, '')}`),
        'Run `yarn widget-schemas:generate` in packages/sdk-ui and commit the result.',
      ].join('\n'),
    );
    process.exitCode = 1;
    return;
  }
  console.log(
    check
      ? `All ${files.length} generated widget schema files are up to date.`
      : `Wrote ${stale.length} of ${files.length} generated widget schema files.`,
  );
};

main();
