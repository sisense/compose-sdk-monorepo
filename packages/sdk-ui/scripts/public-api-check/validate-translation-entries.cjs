// @ts-check

const fs = require('fs');
const path = require('path');
const ts = require('typescript');

/** Fails on `any` and on a module namespace, the two shapes a lost default export gets. */
const consumerSource = (specifier) => `
import translations from '${specifier}';
type IsAny<T> = 0 extends 1 & T ? true : false;
export const notAny: IsAny<typeof translations> = false;
export const list: readonly { language: string; namespace: string }[] = translations;
`;

/**
 * Checks the built `<package>/translations/<locale>` entries the way a consumer uses them:
 * `import translations from '<package>/translations/<locale>'` must type as the translation list
 * and give that list at run time. Run it after a build.
 *
 * @param {string} packageRoot - Root of the package whose node_modules resolve the packages.
 * @param {readonly string[]} packageNames - Packages with a `./translations/*` entry to check.
 * @param {readonly string[]} locales - Locale entries to check, e.g. `['en-us', 'fr-fr']`.
 * @returns {Promise<{ message: string; file: string; line: number }[]>} The violations.
 */
const validateTranslationEntries = async (packageRoot, packageNames, locales) => {
  const specifiers = packageNames.flatMap((name) =>
    locales.map((locale) => `${name}/translations/${locale}`),
  );
  const consumers = new Map(
    specifiers.map((specifier, index) => [
      path.join(packageRoot, `__translation-entry-check-${index}.ts`),
      specifier,
    ]),
  );
  const options = {
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    target: ts.ScriptTarget.ES2020,
    strict: true,
    noEmit: true,
    skipLibCheck: true,
    esModuleInterop: true,
  };
  const host = ts.createCompilerHost(options);
  const readFile = host.readFile.bind(host);
  const fileExists = host.fileExists.bind(host);
  const getSourceFile = host.getSourceFile.bind(host);
  host.readFile = (file) =>
    consumers.has(file) ? consumerSource(consumers.get(file)) : readFile(file);
  host.fileExists = (file) => consumers.has(file) || fileExists(file);
  host.getSourceFile = (file, languageVersion, ...rest) =>
    consumers.has(file)
      ? ts.createSourceFile(file, consumerSource(consumers.get(file)), languageVersion)
      : getSourceFile(file, languageVersion, ...rest);

  const program = ts.createProgram({ rootNames: [...consumers.keys()], options, host });
  const typeViolations = ts
    .getPreEmitDiagnostics(program)
    .filter(({ file }) => file && consumers.has(file.fileName))
    .map(({ file, messageText }) => ({
      message: `"import translations from '${consumers.get(
        file?.fileName ?? '',
      )}'" does not type as the translation list: ${ts.flattenDiagnosticMessageText(
        messageText,
        ' ',
      )}`,
      file: 'package.json',
      line: 1,
    }));

  const runtimeViolations = await Promise.all(
    specifiers.map(async (specifier) => {
      const violation = (reason) => ({
        message: `"import translations from '${specifier}'" ${reason}`,
        file: 'package.json',
        line: 1,
      });
      try {
        // require.resolve picks the `require` condition; the ESM build sits next to it as `.js`
        const url = require('url').pathToFileURL(
          require.resolve(specifier, { paths: [packageRoot] }).replace(/\.cjs$/, '.js'),
        );
        const module = await import(url.href);
        return Array.isArray(module.default) && module.default.length > 0
          ? null
          : violation('gives no translation list at run time');
      } catch (error) {
        return violation(`fails to load: ${error instanceof Error ? error.message : error}`);
      }
    }),
  );

  return [...typeViolations, ...runtimeViolations.filter((violation) => violation !== null)];
};

/**
 * Lists the locales sdk-ui ships as `translations/*` entries.
 *
 * @returns {string[]} Locale names, e.g. `['de-de', 'en-us']`.
 */
const listTranslationLocales = () =>
  fs
    .readdirSync(
      path.join(
        path.dirname(require.resolve('../../package.json')),
        'src/infra/translation/resources/__external__',
      ),
    )
    .filter((file) => file.endsWith('.ts'))
    .map((file) => file.replace(/\.ts$/, ''));

module.exports = { validateTranslationEntries, listTranslationLocales };
