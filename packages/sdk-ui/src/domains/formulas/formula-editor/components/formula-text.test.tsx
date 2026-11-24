import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { FormulaText } from './formula-text';

/** The formula as drawn, with `|` where the line may break between runs. */
const withBreaks = (text: string) => {
  const { container } = render(<FormulaText text={text} />);
  const walker = document.createTreeWalker(
    container,
    NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
  );
  let out = '';
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.nodeName === 'WBR') out += '|';
    else if (node.nodeType === Node.TEXT_NODE) out += node.textContent ?? '';
  }
  return out;
};

describe('FormulaText', () => {
  it('keeps a call with its field whole', () => {
    expect(withBreaks('SUM([Cost])')).toBe('SUM([Cost])');
  });

  it('holds a field chip and what is written up against it on one line', () => {
    render(<FormulaText text="1+SUM([Cost])" />);
    const run = screen.getByText('Cost').parentElement;

    expect(run?.textContent).toBe('SUM([Cost])');
    expect(run).toHaveStyle({ whiteSpace: 'nowrap' });
  });

  it('lets a formula written without spaces break after its operators', () => {
    expect(withBreaks('(SUM([Revenue])-SUM([Cost]))/SUM([Revenue])*100')).toBe(
      '(|SUM([Revenue])-|SUM([Cost]))/|SUM([Revenue])*|100',
    );
  });

  it('lets nested calls break after an opening bracket no field follows, and after a comma', () => {
    expect(withBreaks("ToDateTime(Concat(ToString(GetYear([Admission_Time])), '-01-01'))")).toBe(
      "ToDateTime(|Concat(|ToString(|GetYear([Admission_Time])),| '-01-01'))",
    );
  });
});
