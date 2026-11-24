/** @vitest-environment jsdom */
import { createAttribute, filterFactory, measureFactory } from '@sisense/sdk-data';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { getDefaultThemeSettings } from '@/infra/contexts/theme-provider/default-theme-settings';

import { FilterWidget } from './filter-widget.js';

vi.mock('@/infra/decorators/component-decorators/as-sisense-component', () => ({
  // any: passthrough HOC mock — the wrapped component's concrete shape is irrelevant here.
  asSisenseComponent: () => (Component: any) => Component,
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
  // any: lightweight stub reading only the props under test; full prop typing adds no value here.
  WidgetContainer: ({ headerConfig, styleOptions, children }: any) => (
    <div
      data-testid="widget-container"
      data-bg={styleOptions?.backgroundColor ?? ''}
      data-header-bg={styleOptions?.header?.backgroundColor ?? ''}
      data-header-item-ids={(headerConfig?.items ?? []).map((i: any) => i.id).join(',')}
    >
      {(headerConfig?.items ?? []).map((item: any) => (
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
    // any: stub records only the chart background under test.
    ThemeProvider: ({ theme, children }: any) => (
      <div data-testid="content-theme" data-chart-bg={theme?.chart?.backgroundColor ?? ''}>
        {children}
      </div>
    ),
  };
});

vi.mock('./filter-widget-dropdown', () => ({
  // any: stub only forwards the wiring callbacks under test; full prop typing adds no value here.
  FilterWidgetDropdown: ({
    onFilterUpdate,
    onDateLevelChange,
    onContentHeightChange,
    isMultiselect,
    rankBy,
  }: any) => (
    <div
      data-testid="dropdown"
      data-multiselect={String(isMultiselect)}
      data-ranked-by={rankBy?.name ?? ''}
    >
      <button
        data-testid="fire-filter"
        onClick={() => onFilterUpdate(filterFactory.members(attr, ['France']))}
      />
      <button data-testid="fire-filter-null" onClick={() => onFilterUpdate(null)} />
      <button data-testid="fire-datelevel" onClick={() => onDateLevelChange({ name: 'Years' })} />
      <button data-testid="fire-height-200" onClick={() => onContentHeightChange?.(200)} />
      <button data-testid="fire-height-20" onClick={() => onContentHeightChange?.(20)} />
    </div>
  ),
}));

const attr = createAttribute({ name: 'Country', expression: '[Country.Country]', type: 'text' });
const dateAttr = createAttribute({
  name: 'Years in Date',
  expression: '[Commerce.Date (Calendar)]',
  type: 'datelevel',
});

describe('FilterWidget', () => {
  afterEach(() => vi.clearAllMocks());

  it('renders inside WidgetContainer by default, titled from the attribute name', () => {
    const { getByTestId, getByText } = render(<FilterWidget attribute={attr} />);
    expect(getByTestId('widget-container')).toBeInTheDocument();
    expect(getByText('Country')).toBeInTheDocument();
    expect(getByTestId('dropdown')).toBeInTheDocument();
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

  it('ignores auto height for every filter widget but a Time Frame shown as chips', () => {
    const { getByTestId, rerender } = render(
      <FilterWidget attribute={attr} styleOptions={{ isAutoHeight: true }} />,
    );
    fireEvent.click(getByTestId('fire-height-200'));
    const outer = () => getByTestId('widget-container').parentElement as HTMLElement;
    expect(outer().style.height).toBe('100%');
    rerender(
      <FilterWidget
        attribute={dateAttr}
        filterType="period"
        styleOptions={{ isAutoHeight: true }}
      />,
    );
    fireEvent.click(getByTestId('fire-height-200'));
    expect(outer().style.height).toBe('100%');
    // chips left on after the dimension changed to a text one: the control is a members list
    rerender(
      <FilterWidget
        attribute={attr}
        filterType="period"
        showAsChips
        styleOptions={{ isAutoHeight: true }}
      />,
    );
    fireEvent.click(getByTestId('fire-height-200'));
    expect(outer().style.height).toBe('100%');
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
    expect(onChange).toHaveBeenCalledWith({ type: 'filter/changed', payload: { filter: null } });
  });

  it('bridges a granularity change to a dateLevel/changed event', () => {
    const onChange = vi.fn();
    const { getByTestId } = render(
      <FilterWidget attribute={attr} containerless={true} onChange={onChange} />,
    );
    fireEvent.click(getByTestId('fire-datelevel'));
    expect(onChange).toHaveBeenCalledWith({
      type: 'dateLevel/changed',
      payload: { attribute: { name: 'Years' } },
    });
  });

  it('passes isMultiselect through to the dropdown', () => {
    const { getByTestId } = render(
      <FilterWidget attribute={attr} containerless={true} isMultiselect={false} />,
    );
    expect(getByTestId('dropdown').getAttribute('data-multiselect')).toBe('false');
  });

  it('persists the attribute name as the title when no title is set', () => {
    const onChange = vi.fn();
    render(<FilterWidget attribute={attr} containerless={true} onChange={onChange} />);
    expect(onChange).toHaveBeenCalledWith({
      type: 'title/changed',
      payload: { title: 'Country' },
    });
  });

  it('does not override an explicitly provided title', () => {
    const onChange = vi.fn();
    render(
      <FilterWidget attribute={attr} title="My Filter" containerless={true} onChange={onChange} />,
    );
    expect(onChange).not.toHaveBeenCalledWith(expect.objectContaining({ type: 'title/changed' }));
  });

  it('does not repeatedly emit the default title on re-render', () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <FilterWidget attribute={attr} containerless={true} onChange={onChange} />,
    );
    rerender(<FilterWidget attribute={attr} containerless={true} onChange={onChange} />);
    const titleEvents = onChange.mock.calls.filter((c) => c[0]?.type === 'title/changed');
    expect(titleEvents).toHaveLength(1);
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

  it('still names an unnamed widget after the field, when the field itself changes', () => {
    const onChange = vi.fn();
    const brand = createAttribute({ name: 'Brand', expression: '[Brand.Brand]', type: 'text' });
    const { rerender } = render(
      <FilterWidget attribute={attr} containerless={true} onChange={onChange} />,
    );
    onChange.mockClear();

    rerender(<FilterWidget attribute={brand} containerless={true} onChange={onChange} />);

    expect(onChange).toHaveBeenCalledWith({
      type: 'title/changed',
      payload: { title: 'Brand' },
    });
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
    const { getByTestId, getByText, queryByTestId } = render(<FilterWidget attribute={attr} />);

    expect(getByTestId('widget-container')).toBeInTheDocument();
    expect(getByText('Country')).toBeInTheDocument();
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

  it('still names a widget with the attribute prop alone, as before', () => {
    const onChange = vi.fn();
    render(<FilterWidget attribute={attr} onChange={onChange} />);

    expect(screen.queryByTestId('filter-widget-row')).toBeNull();
    expect(onChange).toHaveBeenCalledWith({
      type: 'title/changed',
      payload: { title: 'Country' },
    });
  });
});
