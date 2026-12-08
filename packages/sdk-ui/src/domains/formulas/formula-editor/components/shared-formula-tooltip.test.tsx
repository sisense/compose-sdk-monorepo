import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ruleValues } from '../__test-helpers__/style-rules';
import { type FormulaUsage, normalizeUsage } from '../core/formula-usage';
import { formatModified, SharedFormulaTooltip } from './shared-formula-tooltip';

// What references the hovered formula, as the instance would answer, and which formula was asked.
const references = vi.hoisted(
  (): { usage: FormulaUsage; isLoading: boolean; asked: (string | undefined)[] } => ({
    usage: { total: 0, unknown: false, groups: [] },
    isLoading: false,
    asked: [],
  }),
);
vi.mock('../hooks/use-formula-usage', () => ({
  useFormulaUsage: (oid: string | undefined) => {
    references.asked.push(oid);
    return { usage: references.usage, isLoading: references.isLoading };
  },
}));

const margin = { name: 'Margin', expression: 'SUM([Revenue]) - SUM([Cost])', oid: 'f1' };
const anchor = { top: 100, left: 900, right: 1200, bottom: 132 } as DOMRect;

const fivePlaces = normalizeUsage([
  {
    formulaId: 'f1',
    usedByWidgets: [
      { title: 'Net revenue', dashboardid: 'd1', dashboardTitle: 'Sales' },
      { title: 'Margin trend', dashboardid: 'd1', dashboardTitle: 'Sales' },
    ],
    usedByFormulas: ['Margin %'],
    usedByDashboards: [
      { dashboardid: 'd1', dashboardTitle: 'Sales' },
      { dashboardid: 'd2', dashboardTitle: 'Ops' },
    ],
  },
]);

beforeEach(() => {
  window.innerWidth = 1440;
  window.innerHeight = 900;
  references.usage = { total: 0, unknown: false, groups: [] };
  references.isLoading = false;
  references.asked = [];
});

describe('the shared formula’s card', () => {
  it('says where the formula is used: the count and every place, in a list that scrolls', () => {
    references.usage = fivePlaces;
    // As the editor mounts it: holding itself open, so its list can be scrolled and its links used.
    render(
      <SharedFormulaTooltip
        formula={margin}
        anchor={anchor}
        dashboardHref={(oid) => `https://host/dash/${oid}`}
        onMouseEnter={vi.fn()}
        onMouseLeave={vi.fn()}
      />,
    );

    expect(references.asked).toContain('f1');
    // With links to use, a dialog named by the formula, not a tooltip.
    const card = screen.getByRole('dialog', { name: margin.name });
    // Five rows, four places: Sales holds its two widgets, so it is no place of its own.
    expect(card).toHaveTextContent('Used in (4)');
    expect(screen.getAllByRole('img')).toHaveLength(5);
    expect(screen.queryByRole('button', { name: /Show all/ })).toBeNull();
    expect(screen.getAllByRole('link', { name: /open sales/i })[0]).toHaveAttribute(
      'href',
      'https://host/dash/d1',
    );
    expect(screen.getByText('Margin %')).toBeInTheDocument();
  });

  it('reads loading and none as Manage does, with no count', async () => {
    references.isLoading = true;
    const { rerender } = render(<SharedFormulaTooltip formula={margin} anchor={anchor} />);
    expect(screen.getByRole('status', { name: 'Loading references' })).toBeInTheDocument();

    references.isLoading = false;
    rerender(<SharedFormulaTooltip formula={margin} anchor={anchor} />);
    // The loader holds for a beat, so a quick answer does not flash it.
    expect(screen.getByRole('status', { name: 'Loading references' })).toBeInTheDocument();
    expect(await screen.findByText(/Not used yet/)).toBeInTheDocument();
    expect(screen.getByRole('tooltip')).toHaveTextContent(/Used in(?! \()/);
  });

  it('styles the definition to wrap, never scroll sideways, scroll past three lines, and break only a run wider than the box', () => {
    render(<SharedFormulaTooltip formula={margin} anchor={anchor} />);

    const box = screen.getByText('Revenue').closest('div');
    expect(box).toHaveStyle({
      whiteSpace: 'pre-wrap',
      overflowX: 'hidden',
      overflowY: 'auto',
      // Three 24px lines, the padding and the border.
      maxHeight: '86px',
    });
    // A run, and the chip in it, may break, but only when wider than the box. Read from the rules:
    // jsdom settles a property by the rules' order, not by their selectors' weight.
    const run = screen.getByText('Revenue').closest('[data-formula-run]');
    const chip = screen.getByText('Revenue').closest('[data-formula-field]');
    if (!run || !chip) throw new Error('expected a run with a chip');
    expect(run).toHaveStyle({ display: 'inline-block', maxWidth: '100%' });
    [run, chip].forEach((part) => {
      expect(ruleValues(part, 'white-space')).toContain('pre-wrap');
      expect(ruleValues(part, 'overflow-wrap')).toContain('anywhere');
    });
    expect(ruleValues(chip, 'max-width')).toContain('calc(100% - 6px)');
  });

  it('stops a long name at two lines, with the whole name on hover', () => {
    const name = `${'Copy of '.repeat(14)}a formula with a very long name`;
    render(<SharedFormulaTooltip formula={{ ...margin, name }} anchor={anchor} />);

    const title = screen.getByText(name);
    expect(title).toHaveAttribute('title', name);
    // Every rule the clamp needs, and the break a long word needs.
    expect(ruleValues(title, 'display')).toContain('-webkit-box');
    expect(ruleValues(title, '-webkit-box-orient')).toContain('vertical');
    expect(ruleValues(title, '-webkit-line-clamp')).toContain('2');
    expect(ruleValues(title, 'overflow')).toContain('hidden');
    expect(ruleValues(title, 'overflow-wrap')).toContain('anywhere');
  });

  it('says when the formula was last changed, and names no one', () => {
    const lastUpdated = '2026-08-14T10:00:00Z';
    render(<SharedFormulaTooltip formula={{ ...margin, lastUpdated }} anchor={anchor} />);

    const card = screen.getByRole('tooltip');
    expect(card).toHaveTextContent(`Modified ${formatModified(lastUpdated, 'en') ?? ''}`);
    expect(card).not.toHaveTextContent(/\bby\b/i);
  });

  it('leaves Used in out for a formula the instance does not store', () => {
    render(
      <SharedFormulaTooltip
        formula={{ name: 'Draft', expression: 'SUM([Cost])' }}
        anchor={anchor}
      />,
    );

    expect(screen.queryByText('Used in')).toBeNull();
  });

  it('offers Manage in its footer only when it is given one, and opens it on a press', async () => {
    const onManage = vi.fn();
    // Held open under the pointer, as the editor mounts it, so its footer can be pressed.
    const card = (manage?: () => void) => (
      <SharedFormulaTooltip
        formula={margin}
        anchor={anchor}
        onMouseEnter={vi.fn()}
        onManage={manage}
      />
    );
    const { rerender } = render(card());
    expect(screen.queryByRole('button', { name: 'Manage' })).toBeNull();

    rerender(card(onManage));
    await userEvent.setup().click(screen.getByRole('button', { name: 'Manage' }));

    expect(onManage).toHaveBeenCalledTimes(1);
  });
});

describe('formatModified', () => {
  it("writes the date in the language it is given, not the browser's", () => {
    const iso = '2026-11-10T09:30:00Z';
    const options = { year: 'numeric', month: 'short', day: 'numeric' } as const;

    expect(formatModified(iso, 'de-DE')).toBe(new Date(iso).toLocaleDateString('de-DE', options));
    expect(formatModified(iso, 'ja-JP')).toBe(new Date(iso).toLocaleDateString('ja-JP', options));
    expect(formatModified(undefined, 'de-DE')).toBeNull();
  });
});
