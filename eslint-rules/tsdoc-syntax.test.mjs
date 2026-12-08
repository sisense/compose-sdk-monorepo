import { RuleTester } from 'eslint';
import { after, describe, it } from 'node:test';

import tsdocSyntax from './tsdoc-syntax.cjs';

RuleTester.afterAll = after;
RuleTester.describe = describe;
RuleTester.it = it;

const doc = (line) => `/**\n * ${line}\n */\nexport const x = 1;\n`;

new RuleTester().run('tsdoc/syntax (TypeDoc references allowed)', tsdocSyntax, {
  valid: [
    doc('{@inheritDoc @sisense/sdk-ui!DashboardHeaderConfig.items}'),
    doc('See {@link @sisense/sdk-ui!ChartProps | the chart props}.'),
    doc('{@inheritDoc @sisense/sdk-data!Filter.config}'),
    doc('See {@link @sisense/sdk-ui#ChartProps}.'),
    doc('See {@link ChartProps}.'),
  ],
  invalid: [
    {
      // a package name without `!` or `#` is still the TSDoc error
      code: doc('See {@link @sisense/sdk-ui.ChartProps}.'),
      errors: [{ messageId: 'tsdoc-reference-missing-hash' }],
    },
    {
      // every other TSDoc check still runs on the same comment
      code: doc('{@inheritDoc @sisense/sdk-ui!ChartProps} -> see above'),
      errors: [{ messageId: 'tsdoc-escape-greater-than' }],
    },
    {
      code: `/**\n * Adds.\n *\n * @param a the first\n */\nexport const add = (a) => a;\n`,
      errors: [{ messageId: 'tsdoc-param-tag-missing-hyphen' }],
    },
  ],
});
