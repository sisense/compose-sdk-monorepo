// @ts-check

/**
 * Whether a module specifier names React or React DOM, or one of their subpaths.
 *
 * @param {string} specifier - The imported specifier.
 * @returns {boolean} `true` for `react`, `react-dom` and their subpaths.
 */
export const isReactSpecifier = (specifier) => /^react(?:-dom)?(?:\/|$)/.test(specifier);
