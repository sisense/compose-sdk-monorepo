import { I18nextProvider } from 'react-i18next';

import { createAttribute, createMeasure } from '@sisense/sdk-data';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { i18nextInstance } from '@/infra/translation/initialize-i18n';

import { QueryDefinition, type QueryDefinitionProps } from './query-definition';
import { QueryPill } from './query-pill';

const PX_PER_CHAR = 10;
const ROW_WIDTH = 300;

const attribute = (name: string) =>
  createAttribute({ name, type: 'text-attribute', expression: `[Table.${name}]` });

const query: QueryDefinitionProps['query'] = {
  measures: [
    createMeasure({
      name: 'Total revenue',
      aggregation: 'sum',
      attribute: createAttribute({
        name: 'Revenue',
        type: 'numeric-attribute',
        expression: '[Commerce.Revenue]',
      }),
    }),
  ],
  dimensions: [attribute('Country'), attribute('Region'), attribute('Category')],
};

/**
 * jsdom lays nothing out: report a width per char for measured items and a fixed width for the row.
 */
const stubLayout = (rowWidth: number) =>
  vi
    .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
    .mockImplementation(function (this: HTMLElement) {
      const measured = this.parentElement?.getAttribute('aria-hidden') === 'true';
      const width = measured
        ? (this.textContent ?? '').length * PX_PER_CHAR
        : this.classList.contains('csdk-w-full')
        ? rowWidth
        : 0;
      return { width, height: 0, top: 0, left: 0, right: width, bottom: 0, x: 0, y: 0 } as DOMRect;
    });

const renderRow = (props: Partial<QueryDefinitionProps> = {}) =>
  render(
    <I18nextProvider i18n={i18nextInstance}>
      <QueryDefinition query={query} overflow="collapse" {...props} />
    </I18nextProvider>,
  );

/** Text of the visible row, without the off-screen measuring layer. */
const visibleRowText = (container: HTMLElement) =>
  Array.from(container.firstElementChild?.children ?? [])
    .filter((child) => child.getAttribute('aria-hidden') !== 'true')
    .map((child) => child.textContent)
    .join('|');

describe('QueryDefinition overflow="collapse"', () => {
  let layout: ReturnType<typeof stubLayout>;
  beforeEach(() => {
    layout = stubLayout(ROW_WIDTH);
  });
  afterEach(() => layout.mockRestore());

  it('observes a row that mounts after an empty query', () => {
    const { container, rerender } = render(
      <I18nextProvider i18n={i18nextInstance}>
        <QueryDefinition query={{}} overflow="collapse" />
      </I18nextProvider>,
    );
    expect(container.firstElementChild).toBeNull();

    rerender(
      <I18nextProvider i18n={i18nextInstance}>
        <QueryDefinition query={query} overflow="collapse" />
      </I18nextProvider>,
    );
    expect(visibleRowText(container)).toBe('Total revenue|by|Country|+2');
  });

  it('reattaches row observation after the query is cleared and filled again', () => {
    const { container, rerender } = renderRow();
    expect(visibleRowText(container)).toBe('Total revenue|by|Country|+2');

    rerender(
      <I18nextProvider i18n={i18nextInstance}>
        <QueryDefinition query={{}} overflow="collapse" />
      </I18nextProvider>,
    );
    expect(container.firstElementChild).toBeNull();

    layout.mockRestore();
    layout = stubLayout(1000);
    rerender(
      <I18nextProvider i18n={i18nextInstance}>
        <QueryDefinition query={query} overflow="collapse" />
      </I18nextProvider>,
    );
    expect(visibleRowText(container)).toBe('Total revenue|by|Country|Region|Category');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('keeps the pills that fit on one row and summarizes the rest as +N', () => {
    // Total revenue(130) by(20) Country(70) = 130 + 4 + 20 + 4 + 70 = 228, plus the indicator
    // (4 + 20) = 252. Region would need 228 + 4 + 60 + 4 + 20 = 316 > 299.
    const { container } = renderRow();
    expect(visibleRowText(container)).toBe('Total revenue|by|Country|+2');
    expect(screen.getByRole('button', { name: 'Show 2 more' })).toHaveTextContent('+2');
    expect(container.firstElementChild).toHaveStyle({ overflow: 'hidden', height: '24px' });
  });

  it('shows no indicator when everything fits', () => {
    layout.mockRestore();
    layout = stubLayout(1000);
    const { container } = renderRow();
    expect(visibleRowText(container)).toBe('Total revenue|by|Country|Region|Category');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('lists the hidden pills in a tooltip on hover', async () => {
    const user = userEvent.setup();
    renderRow();
    await user.hover(screen.getByRole('button', { name: 'Show 2 more' }));
    await waitFor(() => {
      const tooltip = screen.getByRole('tooltip');
      expect(tooltip).toHaveTextContent('Region');
      expect(tooltip).toHaveTextContent('Category');
      expect(tooltip).not.toHaveTextContent('Country');
    });
  });

  it('opens the tooltip on keyboard focus and closes it on Escape', async () => {
    const user = userEvent.setup();
    renderRow();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Show 2 more' })).toHaveFocus();
    await waitFor(() => expect(screen.getByRole('tooltip')).toHaveTextContent('Region'));
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
  });

  it('toggles on Enter after a mouse press that ended outside the indicator', async () => {
    const user = userEvent.setup();
    renderRow();
    const indicator = screen.getByRole('button', { name: 'Show 2 more' });
    await user.pointer({ keys: '[MouseLeft>]', target: indicator });
    await user.pointer({ keys: '[/MouseLeft]', target: document.body });
    await user.unhover(indicator);
    indicator.focus();
    await waitFor(() => expect(screen.getByRole('tooltip')).toBeInTheDocument());
    await user.keyboard('{Enter}');
    await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
  });

  it('scrolls the open list with the arrow keys while focus stays on the indicator', async () => {
    const user = userEvent.setup();
    renderRow();
    await user.tab();
    const list = await waitFor(() => {
      const found = screen.getByRole('tooltip').querySelector('div[style*="overflow-y"]');
      expect(found).not.toBeNull();
      return found as HTMLElement;
    });
    await user.keyboard('{ArrowDown}');
    expect(list.scrollTop).toBe(40);
    expect(screen.getByRole('button', { name: 'Show 2 more' })).toHaveFocus();
  });

  it('does not let clicks on the indicator reach the host', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <I18nextProvider i18n={i18nextInstance}>
        <div onClick={onClick}>
          <QueryDefinition query={query} overflow="collapse" />
        </div>
      </I18nextProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'Show 2 more' }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('opens the tooltip on the first tap and closes it on the next one', async () => {
    const user = userEvent.setup();
    renderRow();
    const indicator = screen.getByRole('button', { name: 'Show 2 more' });
    await user.pointer({ keys: '[TouchA]', target: indicator });
    await waitFor(() => expect(screen.getByRole('tooltip')).toHaveTextContent('Region'));
    await user.pointer({ keys: '[TouchA]', target: indicator });
    await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
  });

  it('keeps the tooltip open when a hovering mouse clicks the indicator', async () => {
    const user = userEvent.setup();
    renderRow();
    await user.click(screen.getByRole('button', { name: 'Show 2 more' }));
    await waitFor(() => expect(screen.getByRole('tooltip')).toHaveTextContent('Region'));
  });

  it('lets a long list of hidden pills scroll inside the tooltip', async () => {
    const user = userEvent.setup();
    renderRow();
    await user.hover(screen.getByRole('button', { name: 'Show 2 more' }));
    const list = await waitFor(() => {
      const found = screen.getByRole('tooltip').querySelector('div[style*="overflow-y"]');
      expect(found).not.toBeNull();
      return found as HTMLElement;
    });
    expect(list).toHaveStyle({ overflowY: 'auto' });
    expect(list.style.maxHeight).toBe('min(50vh, var(--csdk-query-bubble-fit-height, 50vh))');
  });

  it('ellipsizes a pill by width instead of cutting its characters', () => {
    renderRow({ maxPillLength: undefined });
    const label = screen.getAllByText('Total revenue')[0];
    expect(label).toHaveStyle({ textOverflow: 'ellipsis', whiteSpace: 'nowrap' });
  });
});

describe('QueryDefinition overflow default', () => {
  it('keeps wrapping and "Show N more" without the collapse option', () => {
    const { container } = render(
      <I18nextProvider i18n={i18nextInstance}>
        <QueryDefinition query={query} maxVisiblePills={2} />
      </I18nextProvider>,
    );
    expect(container.firstElementChild).toHaveClass('csdk-flex-wrap');
    expect(screen.getByRole('button', { name: 'Show 2 more' })).toBeInTheDocument();
  });
});

describe('QueryPill truncateToWidth', () => {
  const item = { type: 'pill', label: 'Days in Date', category: 'dimension' } as const;
  const renderPill = () =>
    render(
      <I18nextProvider i18n={i18nextInstance}>
        <QueryPill item={item} truncateToWidth />
      </I18nextProvider>,
    );

  afterEach(() => {
    Reflect.deleteProperty(HTMLElement.prototype, 'scrollWidth');
  });

  it('reveals the full label on keyboard focus once it is clipped', async () => {
    Object.defineProperty(HTMLElement.prototype, 'scrollWidth', {
      configurable: true,
      get: () => 120,
    });
    const user = userEvent.setup();
    const { container } = renderPill();
    await user.tab();
    expect(container.querySelector('[tabindex="0"]')).toHaveFocus();
    await waitFor(() => expect(screen.getByRole('tooltip')).toHaveTextContent('Days in Date'));
  });

  it('keeps a native title on a clipped label when the rich tooltip is off', () => {
    Object.defineProperty(HTMLElement.prototype, 'scrollWidth', {
      configurable: true,
      get: () => 120,
    });
    const { container } = render(
      <I18nextProvider i18n={i18nextInstance}>
        <QueryPill item={item} truncateToWidth showTooltip={false} />
      </I18nextProvider>,
    );
    expect(container.querySelector('[title="Days in Date"]')).not.toBeNull();
  });

  it('is neither focusable nor given a tooltip while the label fits', () => {
    const { container } = renderPill();
    expect(container.querySelector('[tabindex]')).toBeNull();
  });

  it('remeasures clipping when the displayed label changes', () => {
    let scrollWidth = 0;
    Object.defineProperty(HTMLElement.prototype, 'scrollWidth', {
      configurable: true,
      get: () => scrollWidth,
    });
    const shortItem = { type: 'pill', label: 'Short', category: 'dimension' } as const;
    const { container, rerender } = render(
      <I18nextProvider i18n={i18nextInstance}>
        <QueryPill item={shortItem} truncateToWidth />
      </I18nextProvider>,
    );
    expect(container.querySelector('[tabindex]')).toBeNull();

    scrollWidth = 120;
    rerender(
      <I18nextProvider i18n={i18nextInstance}>
        <QueryPill item={{ ...shortItem, label: 'Days in Date' }} truncateToWidth />
      </I18nextProvider>,
    );
    expect(container.querySelector('[tabindex="0"]')).not.toBeNull();
  });
});
