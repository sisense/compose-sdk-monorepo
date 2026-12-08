import * as prettier from 'prettier';

/** Language of the code to format: `ts` uses the TypeScript parser, `js` the Babel parser. */
export type CodeType = 'ts' | 'js';

const prettierConfig = {
  semi: true,
  trailingComma: 'all',
  endOfLine: 'lf',
  singleQuote: true,
  printWidth: 100,
  tabWidth: 4,
  arrowParens: 'always',
} as const;

/**
 * Formats generated code with Prettier using the generator's fixed style (4-space indentation,
 * single quotes, trailing commas, 100-character lines).
 *
 * @param code - Source code to format.
 * @param codeType - Language of `code`, which selects the Prettier parser.
 * @returns A promise of the formatted source.
 */
export async function formatCode(code: string, codeType: CodeType) {
  const parser = codeType === 'ts' ? 'typescript' : 'babel';
  return prettier.format(code, { ...prettierConfig, parser });
}
