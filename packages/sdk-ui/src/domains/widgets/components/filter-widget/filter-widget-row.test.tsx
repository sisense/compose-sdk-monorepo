/** @vitest-environment jsdom */
import { useEffect } from 'react';

import { type Attribute, createAttribute, filterFactory } from '@sisense/sdk-data';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { FilterWidgetRow } from './filter-widget-row.js';

/* A filter reports ready from its own effect — on mount for a control with nothing to load
   (Condition, Range), later for one that loads its values (List). The stub does either. */
vi.mock('./filter-widget-dropdown', () => ({
  FilterWidgetDropdown: ({
    onReady,
    onContentHeightChange,
    attribute,
    disabled,
  }: {
    onReady?: () => void;
    onContentHeightChange?: (height: number) => void;
    attribute: Attribute;
    disabled?: boolean;
  }) => {
    // Named inline: a `vi.mock` factory is hoisted above the file's constants.
    const readyOnMount = attribute.name !== 'Later';
    useEffect(() => {
      if (readyOnMount) onReady?.();
      // eslint-disable-next-line react-hooks/exhaustive-deps -- once, as a mount report
    }, []);
    return (
      <>
        <span data-testid={`control-${attribute.name}`} data-disabled={String(Boolean(disabled))} />
        <button data-testid={`ready-${attribute.name}`} onClick={() => onReady?.()}>
          {attribute.name}
        </button>
        <button
          data-testid={`height-${attribute.name}`}
          onClick={() => onContentHeightChange?.(40)}
        />
      </>
    );
  },
}));

/* The row's own measured height: jsdom lays nothing out. */
vi.mock('@/shared/hooks/use-element-height', () => ({
  useElementHeight: () => ({ ref: () => undefined, height: ROW_HEIGHT }),
}));
const ROW_HEIGHT = 120;

/** A filter that reports ready only when its values have loaded — on a click here. */
const LATER = 'Later';
/** A filter that reports ready on mount. */
const AT_ONCE = 'AtOnce';

const attr = (name: string) =>
  createAttribute({ name, expression: `[Table.${name}]`, type: 'text' });

const rowProps = {
  onFilterUpdate: vi.fn(),
  onDateLevelChange: vi.fn(),
};

describe('FilterWidgetRow — room', () => {
  it('gives a chips filter the room its values need, never more than them', () => {
    render(
      <FilterWidgetRow
        {...rowProps}
        dimensions={[
          { attribute: attr('Field') },
          { attribute: attr('Chips'), filterType: 'chips' },
          { attribute: attr('Range'), filterType: 'range' },
        ]}
      />,
    );

    // A chips filter that does not grow leaves no empty space between it and the next filter.
    expect(screen.getByTestId('filter-widget-row-item-1')).toHaveStyle({ flex: '0 1 auto' });
    expect(screen.getByTestId('filter-widget-row-item-0')).toHaveStyle({ flex: '0 0 200px' });
    expect(screen.getByTestId('filter-widget-row-item-2')).toHaveStyle({ flex: '0 1 400px' });
  });

  it('keeps a long label out of the width of its filter, ending it with an ellipsis instead', () => {
    render(
      <FilterWidgetRow
        {...rowProps}
        dimensions={[{ attribute: attr('A'.repeat(80)), filterType: 'chips' }]}
      />,
    );

    // Zero wide, at least the box's width: a long name adds nothing to what the box needs.
    const label = screen.getByTestId('filter-widget-row-label-0');
    expect(label.style.textOverflow).toBe('ellipsis');
    expect(label.style.minWidth).toBe('0');
    expect(label.parentElement).toHaveStyle({ width: '0px', minWidth: '100%' });
  });
});

describe('FilterWidgetRow — readiness', () => {
  it('is ready when every filter reports ready on mount', () => {
    const onReady = vi.fn();
    render(
      <FilterWidgetRow
        {...rowProps}
        dimensions={[{ attribute: attr(AT_ONCE) }, { attribute: attr('B') }]}
        onReady={onReady}
      />,
    );

    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('keeps a mount report and becomes ready once a later filter reports', () => {
    const onReady = vi.fn();
    render(
      <FilterWidgetRow
        {...rowProps}
        dimensions={[{ attribute: attr(AT_ONCE) }, { attribute: attr(LATER) }]}
        onReady={onReady}
      />,
    );
    expect(onReady).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId(`ready-${LATER}`));

    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it('waits for a filter added later before it is ready again', () => {
    const onReady = vi.fn();
    const { rerender } = render(
      <FilterWidgetRow
        {...rowProps}
        dimensions={[{ attribute: attr(AT_ONCE) }]}
        onReady={onReady}
      />,
    );
    expect(onReady).toHaveBeenCalledTimes(1);

    rerender(
      <FilterWidgetRow
        {...rowProps}
        dimensions={[{ attribute: attr(AT_ONCE) }, { attribute: attr(LATER) }]}
        onReady={onReady}
      />,
    );
    expect(onReady).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId(`ready-${LATER}`));
    expect(onReady).toHaveBeenCalledTimes(2);
  });

  it('waits for a filter removed and added back before it is ready again', () => {
    const onReady = vi.fn();
    const both = [{ attribute: attr(AT_ONCE) }, { attribute: attr(LATER) }];
    const { rerender } = render(
      <FilterWidgetRow {...rowProps} dimensions={both} onReady={onReady} />,
    );
    fireEvent.click(screen.getByTestId(`ready-${LATER}`));
    expect(onReady).toHaveBeenCalledTimes(1);

    // The later filter leaves the row with no report after it, then comes back under its old key.
    rerender(
      <FilterWidgetRow
        {...rowProps}
        dimensions={[{ attribute: attr(AT_ONCE) }]}
        onReady={onReady}
      />,
    );
    rerender(<FilterWidgetRow {...rowProps} dimensions={both} onReady={onReady} />);
    onReady.mockClear();

    // Another filter's report does not count the returned one's old record.
    fireEvent.click(screen.getByTestId(`ready-${AT_ONCE}`));
    expect(onReady).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId(`ready-${LATER}`));
    expect(onReady).toHaveBeenCalledTimes(1);
  });
  it('is ready once the only filter still loading leaves the row, and only once', () => {
    const onReady = vi.fn();
    const { rerender } = render(
      <FilterWidgetRow
        {...rowProps}
        dimensions={[{ attribute: attr(AT_ONCE) }, { attribute: attr(LATER) }]}
        onReady={onReady}
      />,
    );
    expect(onReady).not.toHaveBeenCalled();

    const atOnceOnly = [{ attribute: attr(AT_ONCE) }];
    rerender(<FilterWidgetRow {...rowProps} dimensions={atOnceOnly} onReady={onReady} />);
    expect(onReady).toHaveBeenCalledTimes(1);

    // A render that changes no filter does not report again.
    rerender(<FilterWidgetRow {...rowProps} dimensions={atOnceOnly} onReady={onReady} />);
    expect(onReady).toHaveBeenCalledTimes(1);
  });
});

describe('FilterWidgetRow — height', () => {
  it('reports its height only once every filter has reported its own', () => {
    const onContentHeightChange = vi.fn();
    render(
      <FilterWidgetRow
        {...rowProps}
        dimensions={[{ attribute: attr(AT_ONCE) }, { attribute: attr(LATER) }]}
        onContentHeightChange={onContentHeightChange}
      />,
    );
    expect(onContentHeightChange).not.toHaveBeenCalled();

    // The first filter is drawn; the other — value chips whose values still load — is not.
    fireEvent.click(screen.getByTestId(`height-${AT_ONCE}`));
    expect(onContentHeightChange).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId(`height-${LATER}`));
    expect(onContentHeightChange).toHaveBeenCalledWith(ROW_HEIGHT);
  });

  it('waits again for a filter removed and added back under the same key', () => {
    const onContentHeightChange = vi.fn();
    const both = [{ attribute: attr(AT_ONCE) }, { attribute: attr(LATER) }];
    const { rerender } = render(
      <FilterWidgetRow
        {...rowProps}
        dimensions={both}
        onContentHeightChange={onContentHeightChange}
      />,
    );
    fireEvent.click(screen.getByTestId(`height-${AT_ONCE}`));
    fireEvent.click(screen.getByTestId(`height-${LATER}`));
    expect(onContentHeightChange).toHaveBeenCalledTimes(1);

    // The value-chips filter leaves the row, then comes back under its old key, its values loading.
    rerender(
      <FilterWidgetRow
        {...rowProps}
        dimensions={[{ attribute: attr(AT_ONCE) }]}
        onContentHeightChange={onContentHeightChange}
      />,
    );
    rerender(
      <FilterWidgetRow
        {...rowProps}
        dimensions={both}
        onContentHeightChange={onContentHeightChange}
      />,
    );
    onContentHeightChange.mockClear();
    fireEvent.click(screen.getByTestId(`height-${AT_ONCE}`));
    expect(onContentHeightChange).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId(`height-${LATER}`));
    expect(onContentHeightChange).toHaveBeenCalledWith(ROW_HEIGHT);
  });
});

type FilterFlags = { disabled?: boolean; locked?: boolean };

/** One dimension with a Gender filter, its off and lock flags as given. */
const withGenderFilter = (gender: Attribute, config: FilterFlags) => [
  {
    attribute: gender,
    filter: filterFactory.members(gender, ['Female'], {
      guid: 'f-gender',
      disabled: config.disabled,
      locked: config.locked,
    }),
  },
];

describe('FilterWidgetRow — the on/off switch', () => {
  const gender = attr(AT_ONCE);
  const withFilter = (config: FilterFlags = {}) => withGenderFilter(gender, config);

  it('has no switch unless the host shows it', () => {
    render(<FilterWidgetRow {...rowProps} dimensions={withFilter()} />);

    expect(screen.queryByTestId('filter-widget-row-switch-0')).toBeNull();
  });

  it('shows an ON switch on hover or focus, named as the panel names its switch', () => {
    render(<FilterWidgetRow {...rowProps} toggleVisible dimensions={withFilter()} />);

    const input = screen.getByTestId('filter-widget-row-switch-0');
    expect(input.getAttribute('role')).toBe('switch');
    expect(input.getAttribute('aria-checked')).toBe('true');
    expect(input.getAttribute('data-state')).toBe('on');
    // The panel switch's stable name (a key here: the unit tests run without i18n).
    expect(input.getAttribute('aria-label')).toBe('filterTile.toggleSwitch');
    expect(input.closest('[data-switch-visibility]')?.getAttribute('data-switch-visibility')).toBe(
      'on-hover',
    );
  });

  it('keeps an OFF switch shown, and the label in the secondary ink', () => {
    render(
      <FilterWidgetRow {...rowProps} toggleVisible dimensions={withFilter({ disabled: true })} />,
    );

    const input = screen.getByTestId('filter-widget-row-switch-0');
    expect(input.getAttribute('aria-checked')).toBe('false');
    expect(input.getAttribute('data-state')).toBe('off');
    expect(input.closest('[data-switch-visibility]')?.getAttribute('data-switch-visibility')).toBe(
      'always',
    );
    const label = screen.getByTestId('filter-widget-row-label-0');
    const onLabel = render(
      <FilterWidgetRow {...rowProps} toggleVisible dimensions={withFilter()} />,
    ).getAllByTestId('filter-widget-row-label-0')[1];
    expect(label.style.color).not.toBe(onLabel.style.color);
  });

  it.each([
    ['a locked filter that is on', withFilter({ locked: true })],
    ['a dimension without a filter', [{ attribute: gender }]],
  ])('has no switch for %s', (_name, dimensions) => {
    render(<FilterWidgetRow {...rowProps} toggleVisible dimensions={dimensions} />);

    expect(screen.queryByTestId('filter-widget-row-switch-0')).toBeNull();
  });

  it('reports the filter turned off, then on, by click and by Enter', () => {
    const onToggleDisabled = vi.fn();
    const { rerender } = render(
      <FilterWidgetRow
        {...rowProps}
        toggleVisible
        onToggleDisabled={onToggleDisabled}
        dimensions={withFilter()}
      />,
    );
    fireEvent.click(screen.getByTestId('filter-widget-row-switch-0'));
    expect(onToggleDisabled).toHaveBeenLastCalledWith(0, true);

    rerender(
      <FilterWidgetRow
        {...rowProps}
        toggleVisible
        onToggleDisabled={onToggleDisabled}
        dimensions={withFilter({ disabled: true })}
      />,
    );
    fireEvent.keyDown(screen.getByTestId('filter-widget-row-switch-0'), { key: 'Enter' });
    expect(onToggleDisabled).toHaveBeenLastCalledWith(0, false);
    expect(onToggleDisabled).toHaveBeenCalledTimes(2);
  });

  it('tells what a click does in its tooltip', async () => {
    render(<FilterWidgetRow {...rowProps} toggleVisible dimensions={withFilter()} />);

    fireEvent.mouseOver(screen.getByTestId('filter-widget-row-switch-0'));

    expect(await screen.findByText('filterWidget.switch.disable')).toBeTruthy();
  });

  it('draws an off filter’s control disabled, with or without the switch', () => {
    const { rerender } = render(
      <FilterWidgetRow {...rowProps} dimensions={withFilter({ disabled: true })} />,
    );
    expect(screen.getByTestId(`control-${AT_ONCE}`)).toHaveAttribute('data-disabled', 'true');

    rerender(<FilterWidgetRow {...rowProps} toggleVisible dimensions={withFilter()} />);
    expect(screen.getByTestId(`control-${AT_ONCE}`)).toHaveAttribute('data-disabled', 'false');
  });

  it('keeps the row the same without the switch: no room is taken from the label', () => {
    render(<FilterWidgetRow {...rowProps} dimensions={withFilter()} />);

    expect(screen.getByTestId('filter-widget-row-label-0').style.paddingRight).toBe('');
  });
});

describe('FilterWidgetRow — a locked filter', () => {
  const gender = attr(AT_ONCE);
  const country = attr('Country');
  const withFilter = (config: FilterFlags = {}) => withGenderFilter(gender, config);

  it('draws the lock after the label, named for assistive technology, never focusable', () => {
    render(<FilterWidgetRow {...rowProps} dimensions={withFilter({ locked: true })} />);

    const lock = screen.getByTestId('filter-widget-row-lock-0');
    expect(lock.getAttribute('role')).toBe('img');
    // The key: the unit tests run without i18n.
    expect(lock.getAttribute('aria-label')).toBe('filterWidget.lock.locked');
    expect(lock.getAttribute('tabindex')).toBeNull();
    expect(screen.getByTestId('filter-widget-row-label-0').nextElementSibling).toBe(lock);
    expect(screen.getByTestId('filter-widget-row-item-0')).toHaveAttribute('data-locked', 'true');
  });

  it('draws the lock in the label’s ink, the secondary one when the filter is off', () => {
    const { rerender } = render(
      <FilterWidgetRow {...rowProps} dimensions={withFilter({ locked: true })} />,
    );
    const ink = () => screen.getByTestId('filter-widget-row-label-0').style.color;
    expect(screen.getByTestId('filter-widget-row-lock-0').style.color).toBe(ink());

    rerender(
      <FilterWidgetRow {...rowProps} dimensions={withFilter({ locked: true, disabled: true })} />,
    );
    expect(screen.getByTestId('filter-widget-row-lock-0').style.color).toBe(ink());
  });

  it.each([
    ['an unlocked filter', withFilter()],
    ['a dimension without a filter', [{ attribute: gender }]],
  ])('draws no lock for %s', (_name, dimensions) => {
    render(<FilterWidgetRow {...rowProps} toggleVisible dimensions={dimensions} />);

    expect(screen.queryByTestId('filter-widget-row-lock-0')).toBeNull();
    expect(screen.getByTestId('filter-widget-row-item-0')).toHaveAttribute('data-locked', 'false');
  });

  it('draws the control disabled while the filter is on', () => {
    render(<FilterWidgetRow {...rowProps} dimensions={withFilter({ locked: true })} />);

    expect(screen.getByTestId(`control-${AT_ONCE}`)).toHaveAttribute('data-disabled', 'true');
  });

  it('keeps the label in its own ink while the filter is on', () => {
    render(<FilterWidgetRow {...rowProps} dimensions={withFilter({ locked: true })} />);
    const locked = screen.getByTestId('filter-widget-row-label-0').style.color;

    const unlocked = render(
      <FilterWidgetRow {...rowProps} dimensions={withFilter()} />,
    ).getAllByTestId('filter-widget-row-label-0')[1].style.color;
    expect(locked).toBe(unlocked);
  });

  it('shows the OFF switch of a locked filter that is off, always, inert and without a tooltip', async () => {
    const onToggleDisabled = vi.fn();
    render(
      <FilterWidgetRow
        {...rowProps}
        toggleVisible
        onToggleDisabled={onToggleDisabled}
        dimensions={withFilter({ locked: true, disabled: true })}
      />,
    );

    const input = screen.getByTestId('filter-widget-row-switch-0');
    expect(input.getAttribute('role')).toBe('switch');
    expect(input.getAttribute('aria-checked')).toBe('false');
    expect(input.getAttribute('data-state')).toBe('off');
    expect(input).toBeDisabled();
    expect(input.closest('[data-switch-visibility]')?.getAttribute('data-switch-visibility')).toBe(
      'always',
    );

    fireEvent.click(input);
    fireEvent.keyDown(input, { key: 'Enter' });
    fireEvent.mouseOver(input);
    expect(onToggleDisabled).not.toHaveBeenCalled();
    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(screen.queryByText('filterWidget.switch.enable')).toBeNull();
  });

  it('has no switch for a locked filter that is off when the host does not show the switch', () => {
    render(
      <FilterWidgetRow {...rowProps} dimensions={withFilter({ locked: true, disabled: true })} />,
    );

    expect(screen.queryByTestId('filter-widget-row-switch-0')).toBeNull();
    expect(screen.getByTestId(`control-${AT_ONCE}`)).toHaveAttribute('data-disabled', 'true');
  });

  it('locks only its own dimension: the other filter keeps its control and its switch', () => {
    const onToggleDisabled = vi.fn();
    render(
      <FilterWidgetRow
        {...rowProps}
        toggleVisible
        onToggleDisabled={onToggleDisabled}
        dimensions={[
          ...withFilter({ locked: true }),
          {
            attribute: country,
            filter: filterFactory.members(country, ['France'], { guid: 'f-country' }),
          },
        ]}
      />,
    );

    expect(screen.getByTestId(`control-${AT_ONCE}`)).toHaveAttribute('data-disabled', 'true');
    expect(screen.getByTestId('control-Country')).toHaveAttribute('data-disabled', 'false');
    expect(screen.queryByTestId('filter-widget-row-lock-1')).toBeNull();
    expect(screen.getByTestId('filter-widget-row-item-1')).toHaveAttribute('data-locked', 'false');
    expect(screen.queryByTestId('filter-widget-row-switch-0')).toBeNull();
    fireEvent.click(screen.getByTestId('filter-widget-row-switch-1'));
    expect(onToggleDisabled).toHaveBeenCalledWith(1, true);
  });
});

describe('FilterWidgetRow — a placeholder filter', () => {
  const gender = attr(AT_ONCE);

  it('draws neither a switch nor a lock for it, and keeps its control usable', () => {
    render(
      <FilterWidgetRow
        {...rowProps}
        toggleVisible
        dimensions={[
          {
            attribute: gender,
            // A host's stand-in, whatever flags it happens to carry.
            filter: filterFactory.members(gender, [], { locked: true, disabled: true }),
            isFilterPlaceholder: true,
          },
        ]}
      />,
    );

    expect(screen.queryByTestId('filter-widget-row-switch-0')).toBeNull();
    expect(screen.queryByTestId('filter-widget-row-lock-0')).toBeNull();
    expect(screen.getByTestId('filter-widget-row-item-0')).toHaveAttribute('data-locked', 'false');
    expect(screen.getByTestId(`control-${AT_ONCE}`)).toHaveAttribute('data-disabled', 'false');
  });
});
