/** @vitest-environment jsdom */
import type { ComponentProps, ReactNode } from 'react';

import { createAttribute, type Filter, filterFactory, measureFactory } from '@sisense/sdk-data';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { WidgetContainerProps } from '@/domains/widgets/shared/widget-container/widget-container.js';
import { getDefaultThemeSettings } from '@/infra/contexts/theme-provider/default-theme-settings';

import { FilterWidget } from './filter-widget.js';

/** Structural subset of the theme provider's props that its stub reads. */
type ThemeProviderStubProps = {
  theme?: { chart?: { backgroundColor?: string } };
  children?: ReactNode;
};

/** Structural subset of the dropdown's props that its stub reads and calls. */
type DropdownStubProps = {
  onFilterUpdate?: (filter: Filter | null) => void;
  onDateLevelChange?: (attribute: { name: string }) => void;
  onSetup?: () => void;
  isMultiselect?: boolean;
  rankBy?: { name: string };
  filter?: { members?: string[] } | null;
  emptyState?: string;
  attribute?: { expression: string };
};

vi.mock('@/infra/decorators/component-decorators/as-sisense-component', () => ({
  // Passthrough HOC mock — the wrapped component's concrete shape is irrelevant here.
  asSisenseComponent: () => (Component: unknown) => Component,
}));

vi.mock('@/domains/widgets/hooks/use-track-widget-init', () => ({
  useTrackWidgetInit: () => {},
}));

let mockContextReady = true;

/* The two heights the widget measures, outer then content area — 0 (not measured yet) unless a
   test sets them, as in jsdom. */
let mockElementHeights: [number, number] | null = null;
let mockElementHeightCall = 0;
vi.mock('@/shared/hooks/use-element-height', () => ({
  useElementHeight: () => ({
    ref: () => {},
    height: mockElementHeights ? mockElementHeights[mockElementHeightCall++ % 2] : 0,
  }),
}));
vi.mock('@/domains/widgets/hooks/use-widget-context-gate', () => ({
  useWidgetContextGate: () => ({ isContextReady: mockContextReady }),
}));

// Stub the title feature: it returns the header config carrying a title item, so the widget's
// composition can be asserted without pulling in the inline editor and i18n.
vi.mock('@/domains/widgets/shared/widget-header/features/use-widget-header-title', () => ({
  useWidgetHeaderTitle: (headerConfig: object | undefined, { title }: { title?: string }) => ({
    ...headerConfig,
    items: [
      {
        id: 'widget-header-title',
        component: () => <div data-component="title">{title}</div>,
      },
    ],
  }),
}));

// Stub the container so we can assert whether it wraps the dropdown, and render the header items it
// was given — the widget's title now reaches the header as an item, not as a container prop.
vi.mock('@/domains/widgets/shared/widget-container/widget-container.js', () => ({
  // Lightweight stub reading only the props under test.
  WidgetContainer: ({ headerConfig, styleOptions, children }: WidgetContainerProps) => (
    <div
      data-testid="widget-container"
      data-bg={styleOptions?.backgroundColor ?? ''}
      data-header-bg={styleOptions?.header?.backgroundColor ?? ''}
      data-header-item-ids={(headerConfig?.items ?? []).map((i) => i.id).join(',')}
    >
      {(headerConfig?.items ?? []).map((item) => (
        // Mirrors the real cell test id built by `getHeaderItemTestId` (inlined: a `vi.mock` factory
        // is hoisted above this file's imports).
        <div key={item.id} data-testid={`csdk-${item.id}`}>
          {item.component({ size: { width: 28, height: 28 } })}
        </div>
      ))}
      {children}
    </div>
  ),
}));

// Stub the dropdown; expose its wiring props so we can trigger the widget's onChange bridge.
vi.mock('@/infra/contexts/theme-provider', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/infra/contexts/theme-provider')>();
  return {
    ...actual,
    // Stub records only the chart background under test.
    ThemeProvider: ({ theme, children }: ThemeProviderStubProps) => (
      <div data-testid="content-theme" data-chart-bg={theme?.chart?.backgroundColor ?? ''}>
        {children}
      </div>
    ),
  };
});

vi.mock('./filter-widget-dropdown', () => ({
  // Stub only forwards the wiring callbacks under test.
  FilterWidgetDropdown: ({
    onFilterUpdate,
    onDateLevelChange,
    onSetup,
    isMultiselect,
    rankBy,
    filter,
    emptyState,
    attribute,
  }: DropdownStubProps) => (
    <div
      data-testid="dropdown"
      data-attribute={attribute?.expression ?? ''}
      data-multiselect={String(isMultiselect)}
      data-ranked-by={rankBy?.name ?? ''}
      data-filter-members={filter?.members?.join(',') ?? ''}
      data-empty-state={emptyState ?? ''}
    >
      <button data-testid="fire-setup" onClick={() => onSetup?.()} />
      <button
        data-testid="fire-filter"
        onClick={() => onFilterUpdate?.(filterFactory.members(attr, ['France']))}
      />
      <button data-testid="fire-filter-null" onClick={() => onFilterUpdate?.(null)} />
      <button data-testid="fire-datelevel" onClick={() => onDateLevelChange?.({ name: 'Years' })} />
    </div>
  ),
}));

/* The row reports the height it measures on its own element, which jsdom does not lay out; the
   height tests stub it to report what they need. Its own reporting is `filter-widget-row.test.tsx`'s. */
let mockStubRow = false;
vi.mock('./filter-widget-row', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./filter-widget-row')>();
  return {
    ...actual,
    FilterWidgetRow: (props: ComponentProps<typeof actual.FilterWidgetRow>) =>
      mockStubRow ? (
        <div data-testid="row-stub">
          <button
            data-testid="fire-height-200"
            onClick={() => props.onContentHeightChange?.(200)}
          />
          <button data-testid="fire-height-20" onClick={() => props.onContentHeightChange?.(20)} />
        </div>
      ) : (
        <actual.FilterWidgetRow {...props} />
      ),
  };
});

const attr = createAttribute({ name: 'Country', expression: '[Country.Country]', type: 'text' });
const dateAttr = createAttribute({
  name: 'Years in Date',
  expression: '[Commerce.Date (Calendar)]',
  type: 'datelevel',
});

describe('FilterWidget', () => {
  afterEach(() => vi.clearAllMocks());

  it('renders inside WidgetContainer by default, its dimension in the row under a label', () => {
    const { getByTestId } = render(<FilterWidget attribute={attr} />);
    expect(getByTestId('widget-container')).toBeInTheDocument();
    expect(getByTestId('filter-widget-row-label-0').textContent).toBe('Country');
    expect(getByTestId('dropdown')).toBeInTheDocument();
  });

  it('hands the control the filter of a widget without dimensions', () => {
    const { getByTestId } = render(
      <FilterWidget
        attribute={attr}
        filter={filterFactory.members(attr, ['France'])}
        containerless={true}
      />,
    );

    expect(getByTestId('dropdown').getAttribute('data-filter-members')).toBe('France');
  });

  it('hands the dropdown the measure a Rank widget ranks by', () => {
    const revenue = measureFactory.sum(
      createAttribute({ name: 'Revenue', expression: '[Commerce.Revenue]', type: 'numeric' }),
      'Total Revenue',
    );
    const { getByTestId } = render(
      <FilterWidget attribute={attr} filterType="rank" rankBy={revenue} containerless={true} />,
    );

    expect(getByTestId('dropdown').getAttribute('data-ranked-by')).toBe('Total Revenue');
  });

  it('hands the dropdown no measure when none is set', () => {
    const { getByTestId } = render(
      <FilterWidget attribute={attr} filterType="rank" containerless={true} />,
    );

    expect(getByTestId('dropdown').getAttribute('data-ranked-by')).toBe('');
  });

  it('uses the explicit title when provided', () => {
    const { getByText } = render(<FilterWidget attribute={attr} title="My Filter" />);
    expect(getByText('My Filter')).toBeInTheDocument();
  });

  it('composes only the header features it needs — no info button is created', () => {
    const { getByTestId } = render(<FilterWidget attribute={attr} />);

    // A filter control has no query result to describe or refresh.
    expect(getByTestId('widget-container').getAttribute('data-header-item-ids')).toBe(
      'widget-header-title',
    );
  });

  it('keeps the control mounted when auto height switches on, so it does not refetch', () => {
    const { getByTestId, rerender } = render(<FilterWidget attribute={dateAttr} />);
    const control = getByTestId('dropdown');
    rerender(
      <FilterWidget
        attribute={dateAttr}
        filterType="period"
        showAsChips
        styleOptions={{ isAutoHeight: true }}
      />,
    );
    expect(getByTestId('dropdown')).toBe(control);
  });

  it('renders without a container when containerless', () => {
    const { getByTestId, queryByTestId } = render(
      <FilterWidget attribute={attr} containerless={true} />,
    );
    expect(queryByTestId('widget-container')).toBeNull();
    expect(getByTestId('dropdown')).toBeInTheDocument();
  });

  it('bridges a dropdown selection to a filter/changed event', () => {
    const onChange = vi.fn();
    const { getByTestId } = render(
      <FilterWidget attribute={attr} containerless={true} onChange={onChange} />,
    );
    fireEvent.click(getByTestId('fire-filter'));
    const event = onChange.mock.calls.map((c) => c[0]).find((e) => e.type === 'filter/changed');
    expect(event).toBeDefined();
    expect(event.payload.filter.members).toEqual(['France']);
  });

  it('bridges a cleared selection (null) to a filter/changed event', () => {
    const onChange = vi.fn();
    const { getByTestId } = render(
      <FilterWidget attribute={attr} containerless={true} onChange={onChange} />,
    );
    fireEvent.click(getByTestId('fire-filter-null'));
    expect(onChange).toHaveBeenCalledWith({
      type: 'filter/changed',
      payload: { filter: null, index: 0 },
    });
  });

  it('bridges a granularity change to a dateLevel/changed event', () => {
    const onChange = vi.fn();
    const { getByTestId } = render(
      <FilterWidget attribute={attr} containerless={true} onChange={onChange} />,
    );
    fireEvent.click(getByTestId('fire-datelevel'));
    expect(onChange).toHaveBeenCalledWith({
      type: 'dateLevel/changed',
      payload: { attribute: { name: 'Years' }, index: 0 },
    });
  });

  it('passes isMultiselect through to the dropdown', () => {
    const { getByTestId } = render(
      <FilterWidget attribute={attr} containerless={true} isMultiselect={false} />,
    );
    expect(getByTestId('dropdown').getAttribute('data-multiselect')).toBe('false');
  });

  it('takes no title from its attribute — the name is the label in the row', () => {
    const onChange = vi.fn();
    const { getByTestId } = render(<FilterWidget attribute={attr} onChange={onChange} />);

    expect(onChange).not.toHaveBeenCalledWith(expect.objectContaining({ type: 'title/changed' }));
    expect(getByTestId('csdk-widget-header-title').textContent).toBe('');
  });

  /* A date level is part of the attribute's name (`Years in Date`), so a widget that follows the
     name renames itself — and any host-linked filter tile that mirrors that name — every time
     the reader picks a different granularity. A name is given once and belongs to the reader. */
  it('does not rename itself when only the date level changes', () => {
    const onChange = vi.fn();
    const years = createAttribute({
      name: 'Years in Date',
      expression: '[Commerce.Date (Calendar)]',
      type: 'datelevel',
    });
    const quarters = createAttribute({
      name: 'Quarters in Date',
      expression: '[Commerce.Date (Calendar)]',
      type: 'datelevel',
    });
    const { rerender } = render(
      <FilterWidget attribute={years} containerless={true} onChange={onChange} />,
    );
    onChange.mockClear();

    rerender(<FilterWidget attribute={quarters} containerless={true} onChange={onChange} />);

    expect(onChange.mock.calls.filter((c) => c[0]?.type === 'title/changed')).toHaveLength(0);
  });

  it('takes no title from a new field either', () => {
    const onChange = vi.fn();
    const brand = createAttribute({ name: 'Brand', expression: '[Brand.Brand]', type: 'text' });
    const { rerender } = render(
      <FilterWidget attribute={attr} containerless={true} onChange={onChange} />,
    );

    rerender(<FilterWidget attribute={brand} containerless={true} onChange={onChange} />);

    expect(onChange).not.toHaveBeenCalledWith(expect.objectContaining({ type: 'title/changed' }));
  });

  it('reports a flip of the switch as filterDisabled/changed, with the dimension', () => {
    const onChange = vi.fn();
    const { getByTestId } = render(
      <FilterWidget
        attribute={attr}
        filter={filterFactory.members(attr, ['France'], { guid: 'g-country' })}
        toggleVisible
        containerless={true}
        onChange={onChange}
      />,
    );

    fireEvent.click(getByTestId('filter-widget-row-switch-0'));

    expect(onChange).toHaveBeenCalledWith({
      type: 'filterDisabled/changed',
      payload: { disabled: true, index: 0 },
    });
  });

  it('shows no switch unless the host asks for it', () => {
    const { queryByTestId } = render(
      <FilterWidget
        attribute={attr}
        filter={filterFactory.members(attr, ['France'], { guid: 'g-country' })}
        containerless={true}
      />,
    );

    expect(queryByTestId('filter-widget-row-switch-0')).toBeNull();
  });

  describe('with no dimension yet', () => {
    const noDimension = createAttribute({ name: '', expression: '', type: 'text' });

    it('shows the empty state in place of the row', () => {
      const { getByTestId, queryByTestId } = render(
        <FilterWidget attribute={noDimension} emptyState="setupButton" />,
      );

      expect(queryByTestId('filter-widget-row')).toBeNull();
      expect(getByTestId('dropdown').getAttribute('data-empty-state')).toBe('setupButton');
    });

    it('shows the empty state when its only dimension has none, whatever `attribute` names', () => {
      const { getByTestId, queryByTestId } = render(
        <FilterWidget
          attribute={attr}
          dimensions={[{ attribute: noDimension }]}
          emptyState="setupButton"
        />,
      );

      expect(queryByTestId('filter-widget-row')).toBeNull();
      expect(getByTestId('dropdown').getAttribute('data-attribute')).toBe('');
      expect(getByTestId('dropdown').getAttribute('data-empty-state')).toBe('setupButton');
    });

    it('hands the host’s setup callback to the "Set up filter" button', () => {
      const onSetup = vi.fn();
      const { getByTestId } = render(<FilterWidget attribute={noDimension} onSetup={onSetup} />);

      fireEvent.click(getByTestId('fire-setup'));

      expect(onSetup).toHaveBeenCalledTimes(1);
    });
  });
});

describe('FilterWidget — height', () => {
  beforeEach(() => {
    mockStubRow = true;
  });
  afterEach(() => {
    mockStubRow = false;
    vi.clearAllMocks();
  });

  it('grows to its control with auto height on, never below the one-line body', () => {
    const onContentHeightChange = vi.fn();
    const { getByTestId } = render(
      <FilterWidget
        attribute={dateAttr}
        filterType="period"
        showAsChips
        styleOptions={{ isAutoHeight: true }}
        onContentHeightChange={onContentHeightChange}
      />,
    );
    const outer = getByTestId('widget-container').parentElement as HTMLElement;
    fireEvent.click(getByTestId('fire-height-200'));
    const tall = parseFloat(outer.style.height);
    fireEvent.click(getByTestId('fire-height-20'));
    const short = parseFloat(outer.style.height);
    expect(tall - short).toBe(200 - 64);
    expect(onContentHeightChange).toHaveBeenLastCalledWith(20);
  });

  /* Which widgets get auto height is the host's call; the widget follows the option, whatever
     its filter type — a row of one List wraps no less than chips once it has several. */
  it('grows to its row with auto height on for a List too', () => {
    const { getByTestId } = render(
      <FilterWidget attribute={attr} styleOptions={{ isAutoHeight: true }} />,
    );
    const outer = getByTestId('widget-container').parentElement as HTMLElement;
    fireEvent.click(getByTestId('fire-height-200'));
    const tall = parseFloat(outer.style.height);
    fireEvent.click(getByTestId('fire-height-20'));

    expect(tall - parseFloat(outer.style.height)).toBe(200 - 64);
  });

  it.each([
    ['false, as a row beside a chart sets it', { isAutoHeight: false }],
    ['absent', {}],
  ])('keeps Time Frame chips at their cell height when isAutoHeight is %s', (_, styleOptions) => {
    const { getByTestId } = render(
      <FilterWidget
        attribute={dateAttr}
        filterType="period"
        showAsChips
        styleOptions={styleOptions}
      />,
    );
    fireEvent.click(getByTestId('fire-height-200'));
    expect((getByTestId('widget-container').parentElement as HTMLElement).style.height).toBe(
      '100%',
    );
  });

  it('keeps the height its container gives it with auto height off', () => {
    const { getByTestId } = render(<FilterWidget attribute={attr} />);
    fireEvent.click(getByTestId('fire-height-200'));
    expect((getByTestId('widget-container').parentElement as HTMLElement).style.height).toBe(
      '100%',
    );
  });

  it('reports the whole widget height its chips need for a one-time fit, keeping its own height', () => {
    const onFitHeightChange = vi.fn();
    const { getByTestId } = render(
      <FilterWidget attribute={attr} filterType="chips" onFitHeightChange={onFitHeightChange} />,
    );
    fireEvent.click(getByTestId('fire-height-200'));
    fireEvent.click(getByTestId('fire-height-20'));

    const [[tall], [short]] = onFitHeightChange.mock.calls;
    // The overhead (header, borders, space around) is the same in both; the body never goes
    // below the one-line 64px.
    expect(tall - short).toBe(200 - 64);
    expect(short).toBeGreaterThanOrEqual(64);
    expect((getByTestId('widget-container').parentElement as HTMLElement).style.height).toBe(
      '100%',
    );
  });

  it('adds what the container measures around the control — header, borders, space — to the fit', () => {
    mockElementHeights = [300, 250];
    mockElementHeightCall = 0;
    try {
      const onFitHeightChange = vi.fn();
      const { getByTestId } = render(
        <FilterWidget attribute={attr} filterType="chips" onFitHeightChange={onFitHeightChange} />,
      );
      fireEvent.click(getByTestId('fire-height-200'));

      // 300 outer - 250 content area = 50 of overhead around the control.
      expect(onFitHeightChange).toHaveBeenLastCalledWith(250);
    } finally {
      mockElementHeights = null;
    }
  });

  it.each([
    ['a host-drawn chrome', { attribute: attr, filterType: 'chips' as const, containerless: true }],
  ])('reports no fit height for %s', (_name, props) => {
    const onFitHeightChange = vi.fn();
    const { getByTestId } = render(
      <FilterWidget {...props} onFitHeightChange={onFitHeightChange} />,
    );
    fireEvent.click(getByTestId('fire-height-200'));

    expect(onFitHeightChange).not.toHaveBeenCalled();
  });

  /* Every filter type is fitted once after the editor's Apply, not chips alone. */
  it.each([
    ['a List', { attribute: attr }],
    ['the Time Frame dropdown', { attribute: dateAttr, filterType: 'period' as const }],
  ])('reports the fit height for %s too', (_name, props) => {
    const onFitHeightChange = vi.fn();
    const { getByTestId } = render(
      <FilterWidget {...props} onFitHeightChange={onFitHeightChange} />,
    );
    fireEvent.click(getByTestId('fire-height-200'));

    expect(onFitHeightChange).toHaveBeenCalled();
  });
});

describe('FilterWidget while the Sisense context initializes', () => {
  beforeEach(() => {
    mockContextReady = false;
  });
  afterEach(() => {
    mockContextReady = true;
  });

  it('keeps its container and title, and shows the field skeleton in place of the control', () => {
    const { getByTestId, getByText, queryByTestId } = render(
      <FilterWidget attribute={attr} title="My Filter" />,
    );

    expect(getByTestId('widget-container')).toBeInTheDocument();
    expect(getByText('My Filter')).toBeInTheDocument();
    expect(getByTestId('filter-widget-skeleton')).toBeInTheDocument();
    expect(queryByTestId('dropdown')).toBeNull();
  });

  it('shows only the field skeleton when the host provides the chrome', () => {
    const { getByTestId, queryByTestId } = render(
      <FilterWidget attribute={attr} containerless={true} />,
    );

    expect(getByTestId('filter-widget-skeleton')).toBeInTheDocument();
    expect(queryByTestId('widget-container')).toBeNull();
    expect(queryByTestId('dropdown')).toBeNull();
  });

  it('renders the control as soon as the context is ready', () => {
    const { getByTestId, queryByTestId, rerender } = render(
      <FilterWidget attribute={attr} containerless={true} />,
    );

    mockContextReady = true;
    rerender(<FilterWidget attribute={attr} containerless={true} />);

    expect(getByTestId('dropdown')).toBeInTheDocument();
    expect(queryByTestId('filter-widget-skeleton')).toBeNull();
  });
});

/**
 * The widget's surface follows the theme's filter panel colour, so it reads as the filters it
 * belongs with. A background set in Widget Style has to keep winning over that default — the
 * two used to compete as CSS rules, where the theme default outranked the reader's choice.
 */
describe('filter widget chrome background', () => {
  const attr = createAttribute({
    name: 'Country',
    expression: '[Commerce.Country]',
    type: 'text',
  });

  it('defaults the card and header to the theme’s filter panel colour', () => {
    render(<FilterWidget attribute={attr} />);

    const container = screen.getByTestId('widget-container');
    const expected = getDefaultThemeSettings().filter.panel.backgroundColor;
    expect(container.getAttribute('data-bg')).toBe(expected);
    expect(container.getAttribute('data-header-bg')).toBe(expected);
  });

  it('lets a Widget Style background outrank the theme default', () => {
    render(
      <FilterWidget
        attribute={attr}
        styleOptions={{ backgroundColor: '#00FF00', header: { backgroundColor: '#0000FF' } }}
      />,
    );

    const container = screen.getByTestId('widget-container');
    expect(container.getAttribute('data-bg')).toBe('#00FF00');
    expect(container.getAttribute('data-header-bg')).toBe('#0000FF');
  });
});

/**
 * Regression: painting the chrome with the filter panel colour must not move the control's
 * background with it. WidgetContainer republishes its own background as `chart.backgroundColor`
 * for its content, and the control's `Background` token resolves from that — so the chrome
 * default leaked into the control and disagreed with what the Filter Style panel displayed.
 */
describe('filter control background is independent of the chrome', () => {
  const attr = createAttribute({
    name: 'Country',
    expression: '[Commerce.Country]',
    type: 'text',
  });

  it('keeps the control on the widget background role, not the panel colour', () => {
    render(<FilterWidget attribute={attr} />);

    const theme = getDefaultThemeSettings();
    expect(screen.getByTestId('content-theme').getAttribute('data-chart-bg')).toBe(
      theme.chart.backgroundColor,
    );
    // The chrome still takes the panel colour — the two are deliberately different roles.
    expect(screen.getByTestId('widget-container').getAttribute('data-bg')).toBe(
      theme.filter.panel.backgroundColor,
    );
  });
});

describe('FilterWidget — several dimensions', () => {
  const brand = createAttribute({ name: 'Brand', expression: '[Brand.Brand]', type: 'text' });
  const dimensions = [
    { attribute: attr, filterType: 'members' as const },
    { attribute: brand, filterType: 'chips' as const, label: 'Brands' },
  ];

  it('renders one filter per dimension in a row, each under its label', () => {
    render(<FilterWidget attribute={attr} dimensions={dimensions} />);

    expect(screen.getByTestId('filter-widget-row')).toBeTruthy();
    expect(screen.getAllByTestId('dropdown')).toHaveLength(2);
    expect(screen.getByTestId('filter-widget-row-label-0').textContent).toBe('Country');
    expect(screen.getByTestId('filter-widget-row-label-1').textContent).toBe('Brands');
  });

  it('names each filter by its label', () => {
    render(<FilterWidget attribute={attr} dimensions={dimensions} />);

    const item = screen.getByTestId('filter-widget-row-item-1');
    const label = screen.getByTestId('filter-widget-row-label-1');
    expect(item.getAttribute('role')).toBe('group');
    expect(item.getAttribute('aria-labelledby')).toBe(label.id);
  });

  it('sizes a dropdown as a field and chips as chips', () => {
    render(<FilterWidget attribute={attr} dimensions={dimensions} />);

    expect(
      screen.getByTestId('filter-widget-row-item-0').getAttribute('data-filter-row-kind'),
    ).toBe('field');
    expect(
      screen.getByTestId('filter-widget-row-item-1').getAttribute('data-filter-row-kind'),
    ).toBe('chips');
  });

  it('reports a change with the dimension it came from', () => {
    const onChange = vi.fn();
    render(<FilterWidget attribute={attr} dimensions={dimensions} onChange={onChange} />);

    fireEvent.click(screen.getAllByTestId('fire-filter')[1]);
    fireEvent.click(screen.getAllByTestId('fire-datelevel')[1]);

    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'filter/changed',
        payload: expect.objectContaining({ index: 1 }),
      }),
    );
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'dateLevel/changed',
        payload: expect.objectContaining({ index: 1 }),
      }),
    );
  });

  it('places the whole row by Filter Style’s Align', () => {
    render(
      <FilterWidget
        attribute={attr}
        dimensions={dimensions}
        styleOptions={{ control: { alignHorizontal: 'right', alignVertical: 'bottom' } }}
      />,
    );

    const row = screen.getByTestId('filter-widget-row');
    expect(row.style.justifyContent).toBe('flex-end');
    expect(row.style.marginTop).toBe('auto');
    expect(row.style.marginBottom).toBe('0px');
  });

  it('starts at the top left by default', () => {
    render(<FilterWidget attribute={attr} dimensions={dimensions} />);

    const row = screen.getByTestId('filter-widget-row');
    expect(row.getAttribute('data-align-horizontal')).toBe('left');
    expect(row.style.justifyContent).toBe('flex-start');
  });

  it('labels in the control’s ink, as the prototype does — Filter Style reaches it', () => {
    render(
      <FilterWidget
        attribute={attr}
        dimensions={dimensions}
        styleOptions={{ control: { primaryText: '#ff0000' } }}
      />,
    );

    const label = screen.getByTestId('filter-widget-row-label-0');
    expect(label.style.fontWeight).toBe('600');
    expect(label.style.fontSize).toBe('13px');
    expect(label.style.color).toBe('rgb(255, 0, 0)');
  });

  it('takes no title from its dimensions', () => {
    const onChange = vi.fn();
    render(<FilterWidget attribute={attr} dimensions={dimensions} onChange={onChange} />);

    expect(onChange).not.toHaveBeenCalledWith(expect.objectContaining({ type: 'title/changed' }));
    expect(screen.getByTestId('csdk-widget-header-title').textContent).toBe('');
  });

  it('draws a widget with the attribute prop alone as a row of one, the same way', () => {
    render(<FilterWidget attribute={attr} />);

    expect(screen.getByTestId('filter-widget-row')).toBeTruthy();
    expect(screen.getAllByTestId('dropdown')).toHaveLength(1);
    expect(screen.getByTestId('filter-widget-row-label-0').textContent).toBe('Country');
    expect(screen.getByTestId('filter-widget-row-item-0').getAttribute('role')).toBe('group');
  });
});
