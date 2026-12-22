/** @vitest-environment jsdom */
import type { CellItem, PluginConfig } from '@sisense/sdk-pivot-query-client';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { CustomSisenseContextProvider } from '@/infra/contexts/sisense-context/custom-sisense-context-provider';
import type { PivotTableProps } from '@/props';

import { createFakePivotContext, fakePivotProps } from './__test-helpers__/fake-pivot-app';
import type { PivotScriptCellEvent } from './pivot-scripts';
import { PivotTable } from './pivot-table';

// The size observer reports nothing in jsdom, and the pivot draws only once it has a size.
vi.mock('@/shared/components/dynamic-size-container', async (importOriginal) => {
  const { useEffect } = await import('react');
  return {
    ...(await importOriginal<object>()),
    DynamicSizeContainer: ({
      children,
      onSizeChange,
    }: {
      children: JSX.Element;
      onSizeChange: (size: { width: number; height: number }) => void;
    }) => {
      useEffect(() => onSizeChange({ width: 1200, height: 800 }), [onSizeChange]);
      return children;
    },
  };
});

const renderPivot = (props: Partial<PivotTableProps>) => {
  const { context, socket } = createFakePivotContext();
  const getTree = (nextProps: Partial<PivotTableProps>) => (
    <CustomSisenseContextProvider context={context}>
      <PivotTable {...fakePivotProps} {...nextProps} />
    </CustomSisenseContextProvider>
  );
  const { rerender } = render(getTree(props));
  return { socket, update: (nextProps: Partial<PivotTableProps>) => rerender(getTree(nextProps)) };
};

/** The drawn cells with the text, on every grid the pivot draws them in. */
const findCells = async (text: string) => {
  const contents = await screen.findAllByText(text, {}, { timeout: 4000 });
  return contents.map((content) => content.closest('td') as HTMLElement);
};

const transform = (
  target: PluginConfig['target'],
  change: (cell: CellItem) => void,
): PluginConfig => ({ target, handler: (_metadata, cell) => change(cell) });

/** Names the cells a target matches: the handler replaces their content. */
const mark = (target: PluginConfig['target']) =>
  transform(target, (cell) => {
    cell.content = 'matched';
  });

const getTexts = (cells: HTMLElement[]) => new Set(cells.map((cell) => cell.textContent));

// The examples of the Pivot 2.0 JavaScript API reference, as host apps pass them.
describe('PivotTable scripts', () => {
  it('colors the cells of a target and no others', async () => {
    renderPivot({
      pivotScripts: {
        transforms: [
          transform({ type: ['member'], rows: [{ title: ['Category'] }] }, (cell) => {
            cell.style = { ...cell.style, backgroundColor: 'rgb(255, 0, 0)' };
          }),
        ],
      },
    });

    for (const cell of await findCells('Monitors')) {
      expect(cell).toHaveStyle({ backgroundColor: 'rgb(255, 0, 0)' });
    }
    for (const cell of await findCells('0-18')) {
      expect(cell).not.toHaveStyle({ backgroundColor: 'rgb(255, 0, 0)' });
    }
  });

  it('draws the HTML of a cell', async () => {
    renderPivot({
      pivotScripts: {
        transforms: [
          transform(
            { type: ['member'], rows: [{ dim: '[Category.Category]', members: ['Monitors'] }] },
            (cell) => {
              cell.contentType = 'html';
              cell.content = `<b title="${cell.content}">Screens</b>`;
            },
          ),
        ],
      },
    });

    const [content] = await screen.findAllByTitle('Monitors', {}, { timeout: 4000 });
    expect(content).toHaveTextContent('Screens');
    expect(screen.queryByText('Monitors')).toBeNull();
  });

  it('draws a component with the props of the store', async () => {
    const Badge = ({ label }: { label: string }) => <button>{label}</button>;
    renderPivot({
      pivotScripts: {
        transforms: [
          transform(
            { type: ['member'], rows: [{ dim: '[Category.Category]', members: ['Monitors'] }] },
            (cell) => {
              cell.contentType = 'component';
              cell.store = { label: `Open ${cell.value}` };
              cell.content = Badge as unknown as string;
            },
          ),
        ],
      },
    });

    const buttons = await screen.findAllByRole(
      'button',
      { name: 'Open Monitors' },
      { timeout: 4000 },
    );
    expect(buttons.length).toBeGreaterThan(0);
  });

  it.each<[string, PluginConfig['target'], number]>([
    // 3 categories x 3 age ranges
    [
      'one measure under one column member',
      {
        type: ['value'],
        columns: [{ dim: '[Commerce.Condition]', members: ['New'] }],
        values: [{ title: ['Total Cost'] }],
      },
      9 + 3 + 1,
    ],
    // 3 age ranges and the subtotal x (2 conditions and the grand total) x 2 measures
    [
      'the rows of one member',
      { type: ['value'], rows: [{ dim: '[Category.Category]', members: ['Monitors'] }] },
      4 * 6,
    ],
  ])('matches the value cells of %s', async (_name, target, count) => {
    const calls = new Set<string>();
    renderPivot({
      pivotScripts: {
        transforms: [
          { target, handler: ({ rowIndex, colIndex }) => calls.add(`${rowIndex}-${colIndex}`) },
        ],
      },
    });
    await findCells('Monitors');

    expect(calls.size).toBe(count);
  });

  it('matches subtotals by type', async () => {
    renderPivot({ pivotScripts: { transforms: [mark({ type: ['subtotal'] })] } });

    expect(getTexts(await findCells('matched'))).toEqual(new Set(['matched']));
    expect(screen.queryByText('Monitors Total')).toBeNull();
  });

  it('applies the transforms on every page', async () => {
    renderPivot({
      styleOptions: { rowsPerPage: 3 },
      pivotScripts: {
        transforms: [mark({ rows: [{ dim: '[Category.Category]', members: ['GPS Devices'] }] })],
      },
    });
    await findCells('Cameras');
    expect(screen.queryByText('matched')).toBeNull();

    await userEvent.click(screen.getByText('2'));

    expect((await findCells('matched')).length).toBeGreaterThan(0);
  });

  it('applies global styles to headers, members and values', async () => {
    renderPivot({ pivotScripts: { globalStyles: { color: 'rgb(0, 128, 0)' } } });

    await findCells('Monitors');

    // The pivot puts the text color on the content of a cell.
    for (const text of ['Monitors', 'New', 'Total Cost']) {
      for (const content of screen.getAllByText(text)) {
        expect(getComputedStyle(content.closest('.table-grid__content') as Element).color).toBe(
          'rgb(0, 128, 0)',
        );
      }
    }
  });

  it('draws the borders of the global styles, also after they change', async () => {
    // The pivot measures a border on a probe element of 1px, and jsdom has no layout.
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      return new DOMRect(0, 0, 1 + 2 * (parseFloat(this.style.borderWidth) || 0), 1);
    });
    onTestFinished(() => {
      vi.restoreAllMocks();
    });
    const { update } = renderPivot({
      pivotScripts: { globalStyles: { borderWidth: 3, borderColor: 'rgb(255, 0, 0)' } },
    });
    for (const cell of await findCells('Monitors')) {
      expect(cell).toHaveStyle({ borderWidth: '3px', borderRightColor: 'rgb(255, 0, 0)' });
    }

    update({ pivotScripts: { globalStyles: { borderWidth: 2 } } });

    await waitFor(async () => {
      for (const cell of await findCells('Monitors')) {
        expect(cell).toHaveStyle({ borderWidth: '2px' });
      }
    });
  });

  it('draws a border width given as a CSS length in pixels', async () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      return new DOMRect(0, 0, 1 + 2 * (parseFloat(this.style.borderWidth) || 0), 1);
    });
    onTestFinished(() => {
      vi.restoreAllMocks();
    });
    renderPivot({ pivotScripts: { globalStyles: { borderWidth: '2px' } } });

    for (const cell of await findCells('Monitors')) {
      expect(cell).toHaveStyle({ borderWidth: '2px' });
      // the pivot subtracts the border from the content width: a string there gives NaN
      const content = cell.querySelector<HTMLElement>('.table-grid__content');
      expect(content?.style.width ?? '').not.toContain('NaN');
    }
  });

  it('lets a transform win over the formatting of the pivot', async () => {
    renderPivot({
      onHeaderCellFormat: () => ({
        content: 'formatted',
        style: { backgroundColor: 'rgb(0, 0, 255)' },
      }),
      pivotScripts: {
        transforms: [
          transform(
            { type: ['member'], rows: [{ dim: '[Category.Category]', members: ['Monitors'] }] },
            (cell) => {
              cell.content = `${cell.content} and scripted`;
              cell.style = { ...cell.style, backgroundColor: 'rgb(255, 0, 0)' };
            },
          ),
        ],
      },
    });

    for (const cell of await findCells('formatted and scripted')) {
      expect(cell).toHaveStyle({ backgroundColor: 'rgb(255, 0, 0)' });
    }
    for (const cell of await findCells('formatted')) {
      expect(cell).toHaveStyle({ backgroundColor: 'rgb(0, 0, 255)' });
    }
  });

  it('loads the data again when the scripts change, and only then', async () => {
    const pivotScripts = { transforms: [mark({ type: ['grandtotal'] })] };
    const { socket, update } = renderPivot({ pivotScripts });
    await findCells('matched');
    const { queryCount } = socket;

    update({ pivotScripts });
    update({ pivotScripts: { ...pivotScripts } });
    expect(socket.queryCount).toBe(queryCount);

    update({ pivotScripts: undefined });
    await waitFor(() => expect(socket.queryCount).toBe(queryCount + 1));
    await waitFor(() => expect(screen.queryByText('matched')).toBeNull(), { timeout: 4000 });
  });

  it('reports a click, a right-click and hovering with the metadata of the cell', async () => {
    const onPivotCellClick = vi.fn();
    const onPivotCellEnter = vi.fn();
    const onPivotCellLeave = vi.fn();
    renderPivot({ onPivotCellClick, onPivotCellEnter, onPivotCellLeave });
    const [cell] = await findCells('Monitors');
    const expected = expect.objectContaining({
      metadata: expect.objectContaining({
        type: ['member'],
        rows: [expect.objectContaining({ name: '[Category.Category]', member: 'Monitors' })],
      }),
      cell: { value: 'Monitors', content: 'Monitors' },
    });

    const user = userEvent.setup();
    await user.hover(cell);
    await waitFor(() => expect(onPivotCellEnter).toHaveBeenCalledTimes(1));
    await user.click(cell);
    await user.pointer({ keys: '[MouseRight]', target: cell });
    await user.unhover(cell);

    const clicks = onPivotCellClick.mock.calls.map(([event]) => event as PivotScriptCellEvent);
    expect(clicks.map(({ domEvent }) => domEvent.type)).toEqual(['click', 'contextmenu']);
    // The React event, as Pivot 2.0 gave its scripts; the DOM event is its `nativeEvent`.
    expect(clicks[0].domEvent.nativeEvent).toBeInstanceOf(MouseEvent);
    for (const handler of [onPivotCellClick, onPivotCellEnter, onPivotCellLeave]) {
      expect(handler).toHaveBeenCalledWith(expected);
    }
    expect(onPivotCellLeave).toHaveBeenCalledTimes(1);
  });
});
