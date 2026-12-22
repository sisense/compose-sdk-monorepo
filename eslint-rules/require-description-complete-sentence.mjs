import jsdoc from 'eslint-plugin-jsdoc';

const baseRule = jsdoc.rules['require-description-complete-sentence'];

/** A description that is one `{@inheritDoc …}` inline tag and nothing else. */
const INHERIT_DOC_ONLY = /^\{@inheritDoc\s+[^{}]+\}$/i;

/**
 * Reads the block description of a JSDoc comment: the text before its first tag line.
 *
 * @param {string} commentValue - The comment's value, without the `/*` and `*\/` delimiters.
 * @returns {string} The description, trimmed.
 */
const getBlockDescription = (commentValue) => {
  const lines = [];
  for (const rawLine of commentValue.slice(1).split('\n')) {
    const line = rawLine.replace(/^\s*\*? ?/, '');
    if (line.trimStart().startsWith('@')) {
      break;
    }
    lines.push(line);
  }
  return lines.join('\n').trim();
};

/**
 * Tells whether a report concerns the block description of an inheritDoc-only comment.
 *
 * @param {import('eslint').Rule.ReportDescriptor} descriptor - The report the base rule made.
 * @returns {boolean} `true` when the reported comment's whole description is one
 *   `{@inheritDoc …}` tag and the report is on that description's line.
 */
const isInheritDocOnlyDescription = (descriptor) => {
  const { node, loc } = descriptor;
  if (
    !node ||
    node.type !== 'Block' ||
    typeof node.value !== 'string' ||
    !node.value.startsWith('*') ||
    !loc ||
    !node.loc
  ) {
    return false;
  }
  const start = 'start' in loc ? loc.start : loc;
  // Defensive: only guards against a future base rule that reports tag lines after a failed block description.
  return (
    start.line === node.loc.start.line + 1 && INHERIT_DOC_ONLY.test(getBlockDescription(node.value))
  );
};

/**
 * `jsdoc/require-description-complete-sentence`, except that it accepts a description that is
 * only an `{@inheritDoc …}` tag.
 *
 * TypeDoc replaces the tag with the inherited text, which already ends in a period, so the
 * period the base rule asks for (and its fixer adds) would show as ".." in the docs. This rule
 * drops exactly that report. Every other description keeps reporting as before, fixer
 * included, also one that mixes an inheritDoc tag with other text.
 *
 * Accepted limit: after it fails a block description, the base rule does not check the block's
 * `@param` / `@returns` / `@description` descriptions, so in an inheritDoc-only block those are never checked.
 *
 * It replaces the plugin's own rule under the `jsdoc/require-description-complete-sentence` id
 * (see `eslint.config.mjs`), so the suppression baselines stay keyed the same.
 *
 * @type {import('eslint').Rule.RuleModule}
 */
export default {
  meta: {
    ...baseRule.meta,
    docs: {
      ...baseRule.meta.docs,
      description:
        'Requires that block description, explicit `@description`, and `@param`/`@returns` tag ' +
        'descriptions are written in complete sentences, accepting an `{@inheritDoc …}`-only ' +
        'description',
    },
  },

  create(context) {
    const filteringContext = Object.create(context, {
      report: {
        value: (descriptor) => {
          if (!isInheritDocOnlyDescription(descriptor)) {
            context.report(descriptor);
          }
        },
      },
    });
    return baseRule.create(filteringContext);
  },
};
