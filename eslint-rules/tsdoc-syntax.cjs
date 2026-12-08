const tsdoc = require('eslint-plugin-tsdoc');

const baseRule = tsdoc.rules.syntax;

/**
 * A declaration reference that names its package the TypeDoc way: `pkg!Name` or
 * `@scope/pkg!Name`.
 */
const PACKAGE_BANG_REFERENCE = /^(?:@[\w.-]+\/)?[\w.-]+!/;

/**
 * Tells whether a report is TSDoc rejecting a TypeDoc cross-package reference.
 *
 * @param {import('eslint').SourceCode} sourceCode - The linted file's source.
 * @param {import('eslint').Rule.ReportDescriptor} descriptor - The report the base rule made.
 * @returns {boolean} `true` when the report is `tsdoc-reference-missing-hash` on a `pkg!Name`
 *   reference.
 */
const isTypeDocPackageReference = (sourceCode, descriptor) => {
  if (descriptor.messageId !== 'tsdoc-reference-missing-hash' || !descriptor.loc) {
    return false;
  }
  const reference = sourceCode.text.slice(
    sourceCode.getIndexFromLoc(descriptor.loc.start),
    sourceCode.getIndexFromLoc(descriptor.loc.end),
  );
  return PACKAGE_BANG_REFERENCE.test(reference);
};

/**
 * `tsdoc/syntax`, except that it accepts TypeDoc's cross-package declaration references.
 *
 * The docs are generated with TypeDoc, which names another package's export as
 * `{@inheritDoc @sisense/sdk-ui!Name}`: TypeDoc only reads the text before a `!` as a package.
 * The TSDoc parser expects the `@sisense/sdk-ui#Name` form instead and reports the `!` form as
 * `tsdoc-reference-missing-hash`, so a reference that resolves in the docs fails lint. This rule
 * drops exactly that report and keeps every other TSDoc check, including
 * `tsdoc-reference-missing-hash` on a reference without a `!`.
 *
 * It replaces the plugin's own rule under the `tsdoc/syntax` id (see `eslint.config.mjs`), so the
 * suppression baselines stay keyed the same.
 *
 * @type {import('eslint').Rule.RuleModule}
 */
module.exports = {
  meta: {
    ...baseRule.meta,
    docs: {
      ...baseRule.meta.docs,
      description:
        'Validates that TypeScript documentation comments conform to the TSDoc standard, ' +
        "accepting TypeDoc's `pkg!Name` cross-package references",
    },
  },

  create(context) {
    const { sourceCode } = context;
    const filteringContext = Object.create(context, {
      report: {
        value: (descriptor) => {
          if (!isTypeDocPackageReference(sourceCode, descriptor)) {
            context.report(descriptor);
          }
        },
      },
    });
    return baseRule.create(filteringContext);
  },
};
