// @ts-check

/**
 * Module resolution hooks that make loading React fail, registered by `index.mjs` with
 * `module.register`. React is installed in this repository, so without them a React import in the
 * Node entry would load quietly.
 */
import { isReactSpecifier } from './react-specifier.mjs';

/**
 * Throws for `react` and `react-dom` (and their subpaths); resolves everything else as usual.
 *
 * @param {string} specifier - The imported specifier.
 * @param {{ parentURL?: string }} context - The resolution context.
 * @param {(specifier: string, context: object) => Promise<unknown>} nextResolve - The next hook.
 * @returns {Promise<unknown>} The resolution of a non-React specifier.
 */
export async function resolve(specifier, context, nextResolve) {
  if (isReactSpecifier(specifier)) {
    throw new Error(
      `analytics-composer/node must not load React: '${specifier}' imported from ${
        context.parentURL ?? 'the entry'
      }`,
    );
  }
  return nextResolve(specifier, context);
}
