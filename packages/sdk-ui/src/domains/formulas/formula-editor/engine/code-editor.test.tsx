import { createAttribute } from '@sisense/sdk-data';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { FormulaColumn } from '../types';
import { CodeEditor } from './code-editor';

const revenue: FormulaColumn = {
  name: 'Revenue',
  type: 'numeric',
  element: createAttribute({
    name: 'Revenue',
    type: 'numeric-attribute',
    expression: '[Commerce.Revenue]',
    dataSource: { title: 'Sample ECommerce', live: false },
  }),
};

const chips = (container: HTMLElement) =>
  [...container.querySelectorAll('.cm-field-chip')].map((chip) => chip.textContent);

describe('CodeEditor', () => {
  it('draws a token as a chip once a column of its name arrives', () => {
    const props = { value: 'SUM([Revenue])', onChange: () => {}, catalog: [] };
    const { container, rerender } = render(<CodeEditor {...props} columns={[]} />);

    expect(chips(container)).toEqual([]);

    rerender(<CodeEditor {...props} columns={[revenue]} />);

    expect(chips(container)).toEqual(['[Revenue]']);
  });
});
