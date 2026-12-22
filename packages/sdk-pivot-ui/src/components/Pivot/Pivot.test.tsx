import * as React from 'react';

import { act, fireEvent, render, screen, within } from '@testing-library/react';
import path from 'node:path';
import { compile } from 'sass';

import { isPaginationPanelShown, Pivot } from './Pivot';

// Vitest does not load styles, so the panel's own stylesheet is compiled here: the page buttons
// are hidden by it, not by the markup. jsdom resolves computed styles without selector
// specificity, so MUI's later `display: flex` would win there; the tests check instead that a
// `display: none` rule of the stylesheet matches the page buttons.
let panelRules: CSSStyleRule[] = [];
beforeAll(() => {
  const style = document.createElement('style');
  style.textContent = compile(path.resolve(__dirname, '../PaginationPanel/styles.scss')).css;
  document.head.appendChild(style);
  panelRules = Array.from(style.sheet?.cssRules ?? []).filter(
    (rule): rule is CSSStyleRule => rule instanceof CSSStyleRule,
  );
});

const TABLE_HEIGHT = 300;
const PANEL_HEIGHT = 50;
const HOLDER_HEIGHT = 400;

// the grid itself is not under test here: only the pagination below it and the height it gets
const tableHeights: number[] = [];
vi.mock('../PivotTable/PivotTable.js', async () => {
  const ReactModule = await import('react');
  class PivotTable extends ReactModule.Component<{
    height: number;
    onTotalSizeChange?: (height: number) => void;
  }> {
    componentDidMount() {
      this.props.onTotalSizeChange?.(TABLE_HEIGHT);
    }

    hasContent() {
      return true;
    }

    render() {
      tableHeights.push(this.props.height);
      return ReactModule.createElement('div', { 'data-testid': 'pivot-table-stub' });
    }
  }
  return { PivotTable };
});

// jsdom has no layout: the panel reports the height it would have in a browser
beforeEach(() => {
  tableHeights.length = 0;
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (
    this: HTMLElement,
  ) {
    return this.classList.contains('sisense-pivot__pagination-panel') ? PANEL_HEIGHT : 0;
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

const ROWS_PER_PAGE_OPTIONS = [10, 25, 50, 75];

type HarnessSetters = {
  setItemsCount: (itemsCount: number) => void;
  setItemsPerPageOptions: (options: number[]) => void;
  setAlwaysShowItemsPerPageSelect: (isShown: boolean) => void;
};

type HarnessProps = {
  itemsCount: number;
  initialItemsPerPage?: number;
  alwaysShowItemsPerPageSelect?: boolean;
  onHarnessReady?: (setters: HarnessSetters) => void;
  onTotalHeightChange?: (height: number) => void;
  styleProps?: Partial<React.ComponentProps<typeof Pivot>>;
};

/** Holds the page size the way the pivot builder does: a pick re-renders the pivot with it */
const Harness = ({
  itemsCount: initialItemsCount,
  initialItemsPerPage = 25,
  alwaysShowItemsPerPageSelect: initialAlwaysShow,
  onHarnessReady,
  onTotalHeightChange,
  styleProps,
}: HarnessProps) => {
  const [itemsPerPage, setItemsPerPage] = React.useState(initialItemsPerPage);
  const [itemsCount, setItemsCount] = React.useState(initialItemsCount);
  const [itemsPerPageOptions, setItemsPerPageOptions] = React.useState(ROWS_PER_PAGE_OPTIONS);
  const [alwaysShowItemsPerPageSelect, setAlwaysShowItemsPerPageSelect] =
    React.useState(initialAlwaysShow);
  React.useEffect(() => {
    onHarnessReady?.({ setItemsCount, setItemsPerPageOptions, setAlwaysShowItemsPerPageSelect });
  }, [onHarnessReady]);
  return (
    <Pivot
      width={800}
      height={HOLDER_HEIGHT}
      isPaginated={true}
      isAutoHeight={false}
      isFullWidth={false}
      isFixedEnabled={true}
      itemsCount={itemsCount}
      totalItemsCount={itemsCount}
      totalRecordsCount={itemsCount}
      limitReached={false}
      columnsCount={3}
      totalColumnsCount={3}
      itemsPerPage={itemsPerPage}
      itemsPerPageOptions={itemsPerPageOptions}
      alwaysShowItemsPerPageSelect={alwaysShowItemsPerPageSelect}
      onTotalHeightChange={onTotalHeightChange}
      activePage={0}
      onSortingSettingsChanged={() => {}}
      onItemsPerPageChange={setItemsPerPage}
      {...styleProps}
    />
  );
};

const getPanel = () => document.querySelector('.sisense-pivot__pagination-panel');

const arePageButtonsShown = () => {
  const pageButtons = getPanel()?.querySelector('.MuiPagination-ul');
  return (
    Boolean(pageButtons) &&
    !panelRules.some(
      (rule) => rule.style.display === 'none' && pageButtons?.matches(rule.selectorText),
    )
  );
};

const pickRowsPerPage = (value: number) => {
  fireEvent.mouseDown(screen.getByTestId('TablePaginationSelect'));
  fireEvent.click(within(screen.getByRole('listbox')).getByRole('option', { name: `${value}` }));
};

describe('Pivot pagination', () => {
  it('hides the panel when all rows fit on one page and the user picked nothing', () => {
    render(<Harness itemsCount={20} />);

    expect(getPanel()).toBeNull();
  });

  it('shows page buttons when the rows need more than one page', () => {
    render(<Harness itemsCount={40} />);

    const panel = getPanel();
    expect(panel).not.toBeNull();
    expect(arePageButtonsShown()).toBe(true);
    expect(screen.getByTestId('TablePaginationSelect').textContent).toBe('25');
  });

  it('keeps the picked value and the selector after picking more rows than the table has', () => {
    render(<Harness itemsCount={40} />);

    pickRowsPerPage(75);

    const panel = getPanel();
    expect(panel).not.toBeNull();
    expect(arePageButtonsShown()).toBe(false);
    expect(screen.getByTestId('TablePaginationSelect').textContent).toBe('75');
  });

  it('lets the user go back to a smaller value after that', () => {
    render(<Harness itemsCount={40} />);

    pickRowsPerPage(75);
    pickRowsPerPage(10);

    expect(arePageButtonsShown()).toBe(true);
    expect(screen.getByTestId('TablePaginationSelect').textContent).toBe('10');
  });

  it('hides the panel when even the smallest value would leave one page', () => {
    let setters: HarnessSetters | undefined;
    render(
      <Harness
        itemsCount={40}
        onHarnessReady={(harnessSetters) => {
          setters = harnessSetters;
        }}
      />,
    );

    pickRowsPerPage(75);
    act(() => setters?.setItemsCount(8));

    expect(getPanel()).toBeNull();
  });

  it('keeps only the standalone select when it is always shown', () => {
    render(<Harness itemsCount={40} alwaysShowItemsPerPageSelect={true} />);

    pickRowsPerPage(75);

    expect(getPanel()).toBeNull();
    expect(screen.getByTestId('overlay-rows-per-page-select')).toBeTruthy();
  });
});

describe('Pivot height around the pagination panel', () => {
  const lastTableHeight = () => tableHeights[tableHeights.length - 1];

  const renderAfterPick = (onTotalHeightChange?: (height: number) => void) => {
    let setters: HarnessSetters | undefined;
    render(
      <Harness
        itemsCount={40}
        onTotalHeightChange={onTotalHeightChange}
        onHarnessReady={(harnessSetters) => {
          setters = harnessSetters;
        }}
      />,
    );
    pickRowsPerPage(75);
    return setters as HarnessSetters;
  };

  it('leaves room for the panel that stays after the pick', () => {
    renderAfterPick();

    expect(getPanel()).not.toBeNull();
    expect(lastTableHeight()).toBe(HOLDER_HEIGHT - PANEL_HEIGHT);
  });

  it.each([
    ['the options change so that no smaller one splits the rows', { options: [50, 75] }],
    ['the standalone select is turned on', { alwaysShow: true }],
  ])('gives the room back when %s', (_name, change) => {
    const onTotalHeightChange = vi.fn();
    const setters = renderAfterPick(onTotalHeightChange);
    const totalWithPanel = onTotalHeightChange.mock.lastCall?.[0] as number;
    expect(totalWithPanel).toBeGreaterThanOrEqual(TABLE_HEIGHT + PANEL_HEIGHT);

    act(() => {
      if ('options' in change) setters.setItemsPerPageOptions(change.options);
      if ('alwaysShow' in change) setters.setAlwaysShowItemsPerPageSelect(change.alwaysShow);
    });

    expect(getPanel()).toBeNull();
    expect(lastTableHeight()).toBe(HOLDER_HEIGHT);
    expect(onTotalHeightChange).toHaveBeenLastCalledWith(totalWithPanel - PANEL_HEIGHT);
  });
});

describe('isPaginationPanelShown', () => {
  const props = {
    isPaginated: true,
    itemsCount: 40,
    itemsPerPage: 75,
    itemsPerPageOptions: ROWS_PER_PAGE_OPTIONS,
    alwaysShowItemsPerPageSelect: false,
  };

  it.each([
    ['not paginated', { ...props, isPaginated: false }, true, false],
    ['more than one page', { ...props, itemsPerPage: 25 }, false, true],
    ['one page, no pick', props, false, false],
    ['one page after a pick', props, true, true],
    [
      'one page after a pick, rows fit the smallest value',
      { ...props, itemsCount: 10 },
      true,
      false,
    ],
    [
      'one page after a pick, standalone select',
      { ...props, alwaysShowItemsPerPageSelect: true },
      true,
      false,
    ],
    ['one page after a pick, no options', { ...props, itemsPerPageOptions: [] }, true, false],
  ])('%s', (_name, input, isItemsPerPageChanged, expected) => {
    expect(isPaginationPanelShown(input, isItemsPerPageChanged)).toBe(expected);
  });
});

describe('Pivot styling', () => {
  /** The values of a CSS property across the stylesheet rules on the page. */
  const declaredValues = (property: string): string[] =>
    Array.from(document.styleSheets)
      .flatMap((sheet) => Array.from(sheet.cssRules))
      .filter((rule): rule is CSSStyleRule => 'selectorText' in rule)
      .map((rule) => rule.style.getPropertyValue(property))
      .filter(Boolean);

  it('passes the text size and the alternating fill colors to the styling wrapper', () => {
    render(
      <Harness
        itemsCount={5}
        styleProps={{
          fontSize: 17,
          alternatingRowsFillColor: '#e1e2e3',
          alternatingColumnsFillColor: '#d4d5d6',
          fillOptions: { alternatingRows: true, alternatingColumns: true },
        }}
      />,
    );

    expect(declaredValues('font-size')).toContain('17px');
    const backgrounds = declaredValues('background-color');
    expect(backgrounds).toContain('#e1e2e3');
    expect(backgrounds).toContain('#d4d5d6');
  });
});
