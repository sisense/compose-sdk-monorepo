import { RuleTester } from 'eslint';
import { after, describe, it } from 'node:test';

import requireDescriptionCompleteSentence from './require-description-complete-sentence.mjs';

RuleTester.afterAll = after;
RuleTester.describe = describe;
RuleTester.it = it;

const options = [{ abbreviations: ['e.g', 'i.e'] }];

const doc = (...lines) =>
  `/**\n${lines
    .map((line) => (line ? ` * ${line}` : ' *'))
    .join('\n')}\n */\nexport const x = 1;\n`;

new RuleTester().run(
  'jsdoc/require-description-complete-sentence (inheritDoc-only descriptions allowed)',
  requireDescriptionCompleteSentence,
  {
    valid: [
      { code: doc('{@inheritDoc ChartProps.dataSet}'), options },
      { code: 'class A {\n  /** {@inheritDoc X.y} */\n  b = 1;\n}\n', options },
      { code: doc('{@inheritDoc @sisense/sdk-ui!X.y}'), options },
      { code: doc('{@inheritdoc X}'), options },
      { code: doc('{@inheritDoc X}', '', '@internal'), options },
      {
        // Documented limit: the base rule stops after the block description, so tag
        // descriptions in an inheritDoc-only block are never checked.
        code: doc('{@inheritDoc X}', '', '@param x lower case no period'),
        options,
      },
      { code: doc('Does it.'), options },
    ],
    invalid: [
      {
        // inheritDoc mixed with other text is checked as before
        code: doc('{@inheritDoc X}', 'and more'),
        output: doc('{@inheritDoc X}', 'and more.'),
        options,
        errors: [{ message: 'Sentences must end with a period.' }],
      },
      {
        code: doc('{@inheritDoc X} {@inheritDoc Y}'),
        output: doc('{@inheritDoc X} {@inheritDoc Y}.'),
        options,
        errors: [{ message: 'Sentences must end with a period.' }],
      },
      {
        code: doc('Does it.', '', 'second paragraph'),
        output: doc('Does it.', '', 'Second paragraph.'),
        options,
        errors: [
          { message: 'Sentences should start with an uppercase character.' },
          { message: 'Sentences must end with a period.' },
        ],
      },
      {
        code: doc('Does it'),
        output: doc('Does it.'),
        options,
        errors: [{ message: 'Sentences must end with a period.' }],
      },
    ],
  },
);
