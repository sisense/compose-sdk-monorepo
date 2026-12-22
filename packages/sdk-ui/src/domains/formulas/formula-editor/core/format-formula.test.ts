import { describe, expect, it } from 'vitest';

import type { FunctionDefinition } from '../types';
import { FORMAT_WIDTH, type FormatChange, formatChanges, formatFormula } from './format-formula';
import { defaultFunctionCatalog } from './function-catalog';

const lines = (...rows: string[]) => rows.join('\n');

const applied = (text: string, changes: FormatChange[]) =>
  [...changes]
    .reverse()
    .reduce((out, { from, to, insert }) => out.slice(0, from) + insert + out.slice(to), text);

/** Fields and strings, which Format must keep byte for byte. */
const literals = (text: string) =>
  text.match(/\[[^\]]*]|'(?:[^'\\]|\\.|'')*'|"(?:[^"\\]|\\.|"")*"/g);

/** Every example the catalogue holds, a calculated dimension's included. */
const catalogExamples = (entry: FunctionDefinition): string[] => {
  const forms = [
    entry,
    ...(entry.calculatedDimensionOverride ? [entry.calculatedDimensionOverride] : []),
  ];
  return forms.flatMap((form) => [
    ...(form.example ? [form.example] : []),
    ...(form.signatures ?? []).flatMap(({ example }) => (example ? [example] : [])),
  ]);
};
const examples = [...new Set(defaultFunctionCatalog.flatMap(catalogExamples))];

describe('formatFormula', () => {
  it('keeps a token whose name holds square brackets whole', () => {
    expect(formatFormula('SUM([Sales [EU]])*2')).toBe('SUM([Sales [EU]]) * 2');
  });

  it('keeps a formula that fits on one line, spaced', () => {
    expect(formatFormula('SUM([Revenue])-SUM([Cost])')).toBe('SUM([Revenue]) - SUM([Cost])');
    expect(formatFormula('(SUM([Revenue]),[Country])')).toBe('(SUM([Revenue]), [Country])');
    expect(formatFormula('SUM( [Revenue] )')).toBe('SUM([Revenue])');
    expect(formatFormula('[a] + [b] + [c] + [d] + [e]')).toBe('[a] + [b] + [c] + [d] + [e]');
  });

  it('breaks the outer chain first, each operator leading its line', () => {
    expect(formatFormula('(SUM([Total Revenue])-SUM([Total Cost]))/SUM([Total Revenue])*100')).toBe(
      lines('(SUM([Total Revenue]) - SUM([Total Cost]))', '/ SUM([Total Revenue])', '* 100'),
    );
  });

  it('keeps a term of a higher precedence on one line', () => {
    expect(
      formatFormula('SUM([Total Revenue]) + SUM([Total Tax]) * 0.2 - SUM([Total Cost]) / 2'),
    ).toBe(lines('SUM([Total Revenue])', '+ SUM([Total Tax]) * 0.2', '- SUM([Total Cost]) / 2'));
  });

  it('puts each argument of a call that does not fit on its own line', () => {
    expect(
      formatFormula(
        'IF(CONTRIBUTION(SUM([Revenue])) > 0.1, SUM([Revenue]) / SUM([Cost]), IF(SUM([Cost]) > 0, SUM([Revenue]) / SUM([Cost]) * 100, 0))',
      ),
    ).toBe(
      lines(
        'IF(',
        '  CONTRIBUTION(SUM([Revenue])) > 0.1,',
        '  SUM([Revenue]) / SUM([Cost]),',
        '  IF(',
        '    SUM([Cost]) > 0,',
        '    SUM([Revenue]) / SUM([Cost]) * 100,',
        '    0',
        '  )',
        ')',
      ),
    );
  });

  it('breaks a measured value and a group like a call', () => {
    expect(formatFormula('(SUM([Revenue]), [Country], [Category], PREV([Years], 1))')).toBe(
      lines('(', '  SUM([Revenue]),', '  [Country],', '  [Category],', '  PREV([Years], 1)', ')'),
    );
    expect(
      formatFormula(
        '(SUM([Revenue]) - (SUM([Revenue]), PREV([Years], 1))) / (SUM([Revenue]), PREV([Years], 1))',
      ),
    ).toBe(
      lines(
        '(',
        '  SUM([Revenue])',
        '  - (SUM([Revenue]), PREV([Years], 1))',
        ')',
        '/ (SUM([Revenue]), PREV([Years], 1))',
      ),
    );
  });

  it('puts each WHEN of a CASE that does not fit on its own line', () => {
    const layout = lines(
      'CASE',
      "  WHEN [Age] < 18 THEN 'Minor'",
      "  WHEN [Age] < 65 THEN 'Adult'",
      "  ELSE 'Senior'",
      'END',
    );
    expect(
      formatFormula(
        "CASE WHEN [Age] < 18 THEN 'Minor' WHEN [Age] < 65 THEN 'Adult' ELSE 'Senior' END",
      ),
    ).toBe(layout);
    expect(formatFormula(layout)).toBe(layout);
    expect(formatFormula('CASE WHEN [Margin] < 0 THEN -1 ELSE 1 END')).toBe(
      'CASE WHEN [Margin] < 0 THEN -1 ELSE 1 END',
    );
  });

  it('lays a formula out the same however it was broken before', () => {
    expect(formatFormula('IF(\n  [a] > 0,\n  1,\n  0\n)')).toBe('IF([a] > 0, 1, 0)');
  });

  it('writes function names and keywords in capitals, fields and strings as written', () => {
    expect(formatFormula("case when sum([revenue]) > 0 then 'y' else 'n' end")).toBe(
      "CASE WHEN SUM([revenue]) > 0 THEN 'y' ELSE 'n' END",
    );
    expect(formatFormula('[a] is not null and not [b] between 1 and 2')).toBe(
      '[a] IS NOT NULL AND NOT [b] BETWEEN 1 AND 2',
    );
    // A call after BETWEEN is the calculated dimension's function, not the infix keyword.
    expect(formatFormula('if(between([age], 18, 65), 1, 0)')).toBe(
      'IF(BETWEEN([age], 18, 65), 1, 0)',
    );
    // Not a catalogue function: left as typed, for validation to point at.
    expect(formatFormula('mySum([a])')).toBe('mySum([a])');
  });

  it('keeps a sign on its operand', () => {
    expect(formatFormula('SUM([Revenue]) * -1')).toBe('SUM([Revenue]) * -1');
    expect(formatFormula('-SUM([Revenue])')).toBe('-SUM([Revenue])');
    expect(formatFormula('ABS(- SUM([Revenue]))')).toBe('ABS(-SUM([Revenue]))');
  });

  it('keeps numbers, strings, comparisons and parentheses whole', () => {
    expect(formatFormula('[x]*1e5')).toBe('[x] * 1e5');
    expect(formatFormula("IF([Name] = 'It''s', 1, 0)")).toBe("IF([Name] = 'It''s', 1, 0)");
    expect(formatFormula("LIKE([Category],'A + B%')")).toBe("LIKE([Category], 'A + B%')");
    expect(formatFormula('IF([a]<>[b],1,0)')).toBe('IF([a] <> [b], 1, 0)');
    expect(formatFormula('IF(SUM([Sales])<=100,1,0)')).toBe('IF(SUM([Sales]) <= 100, 1, 0)');
    expect(formatFormula('((SUM([a])))')).toBe('((SUM([a])))');
  });

  it('keeps a keyword apart from the parenthesis after it', () => {
    expect(formatFormula('NOT([a] > 0)')).toBe('NOT ([a] > 0)');
    expect(formatFormula("[Country] IN('US','UK')")).toBe("[Country] IN ('US', 'UK')");
    expect(formatFormula('[a] > 0 AND([b] < 1)')).toBe('[a] > 0 AND ([b] < 1)');
  });

  it('leaves a formula it cannot read as it is', () => {
    for (const unreadable of [
      'SUM([Revenue]',
      'SUM([Revenue]))',
      'CASE WHEN [a] > 0 THEN 1',
      '[a] @ [b]',
      'SUM([Revenue)',
      '[a] [b]',
      "1+'open",
      'IF([a]="b,1,0)',
      '   ',
      '',
    ]) {
      expect(formatFormula(unreadable)).toBe(unreadable);
    }
  });

  it('breaks a comparison that does not fit before its operator', () => {
    expect(formatFormula('IF([Revenue from retail stores]>[Revenue from online stores],1,0)')).toBe(
      lines(
        'IF(',
        '  [Revenue from retail stores]',
        '  > [Revenue from online stores],',
        '  1,',
        '  0',
        ')',
      ),
    );
    expect(formatFormula('IF([a]>0,1,0)')).toBe('IF([a] > 0, 1, 0)');
  });

  it('leaves a formula nested deeper than it can safely read as it is', () => {
    const nested = (depth: number) => `${'('.repeat(depth)}[a]${')'.repeat(depth)}`;
    expect(formatFormula(nested(20))).toBe(nested(20));
    expect(formatFormula(`${nested(20)}+1`)).toBe(`${nested(20)} + 1`);
    for (const deep of [nested(5000), `${'-'.repeat(5000)}1`, `${'NOT '.repeat(5000)}[a]`]) {
      expect(formatFormula(deep)).toBe(deep);
    }
  });

  describe.each(examples)('the catalogue example %s', (example) => {
    const formatted = formatFormula(example);

    it('formats to a layout that a second Format keeps', () => {
      expect(formatFormula(formatted)).toBe(formatted);
    });

    it('keeps every token', () => {
      expect(literals(formatted)).toEqual(literals(example));
      expect(formatted.replace(/\s+/g, '').toLowerCase()).toBe(
        example.replace(/\s+/g, '').toLowerCase(),
      );
    });

    it('fits every line in the width', () => {
      // Only a line that holds nothing but one string, such as an R script, cannot break.
      const tooWide = formatted
        .split('\n')
        .filter((row) => row.length > FORMAT_WIDTH && !/^\s*"[^"]*",?$/.test(row));
      expect(tooWide).toEqual([]);
    });
  });

  it.each(examples.filter((example) => example.length <= FORMAT_WIDTH))(
    'keeps the catalogue example %s as it is, but for the case of names',
    (example) => {
      expect(formatFormula(example).toLowerCase()).toBe(example.toLowerCase());
    },
  );
});

describe('formatChanges', () => {
  it('changes only the gaps and the letters that Format changes', () => {
    expect(formatChanges('sum([Revenue])-[Cost]')).toEqual([
      { from: 0, to: 1, insert: 'S' },
      { from: 1, to: 2, insert: 'U' },
      { from: 2, to: 3, insert: 'M' },
      { from: 14, to: 14, insert: ' ' },
      { from: 15, to: 15, insert: ' ' },
    ]);
    expect(formatChanges('  [a]+[b]  ')).toEqual([
      { from: 0, to: 2, insert: '' },
      { from: 5, to: 5, insert: ' ' },
      { from: 6, to: 6, insert: ' ' },
      { from: 9, to: 11, insert: '' },
    ]);
  });

  it('changes nothing in a formatted formula or one it cannot read', () => {
    expect(formatChanges('SUM([Revenue]) - SUM([Cost])')).toEqual([]);
    expect(formatChanges('SUM([Revenue]')).toEqual([]);
    expect(formatChanges('')).toEqual([]);
  });

  it.each([
    '(SUM([Total Revenue])-SUM([Total Cost]))/SUM([Total Revenue])*100',
    "case when [Age] < 18 then 'Minor' when [Age] < 65 then 'Adult' else 'Senior' end",
    'IF(\n  [a] > 0,\n  1,\n  0\n)',
    ...examples,
  ])('turns %s into what formatFormula gives', (expression) => {
    expect(applied(expression, formatChanges(expression))).toBe(formatFormula(expression));
  });
});
