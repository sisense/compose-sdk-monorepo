/** @vitest-environment jsdom */
import { useEffect } from 'react';

import { type Attribute, createAttribute } from '@sisense/sdk-data';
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
  }: {
    onReady?: () => void;
    onContentHeightChange?: (height: number) => void;
    attribute: Attribute;
  }) => {
    // Named inline: a `vi.mock` factory is hoisted above the file's constants.
    const readyOnMount = attribute.name !== 'Later';
    useEffect(() => {
      if (readyOnMount) onReady?.();
      // eslint-disable-next-line react-hooks/exhaustive-deps -- once, as a mount report
    }, []);
    return (
      <>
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
    expect(screen.getByTestId('filter-widget-row-label-0')).toHaveStyle({
      width: '0px',
      minWidth: '100%',
      textOverflow: 'ellipsis',
    });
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
