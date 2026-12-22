/** @vitest-environment jsdom */
import { createElement } from 'react';

import type { Metadata, PluginConfig } from '@sisense/sdk-pivot-query-client';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { CustomSisenseContextProvider } from '@/infra/contexts/sisense-context/custom-sisense-context-provider';

import { createFakePivotContext, fakePivotProps } from './__test-helpers__/fake-pivot-app';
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

/** The cell as an untyped script sees it: any component may be its content. */
type ScriptCell = {
  value?: string;
  content: unknown;
  contentType: string;
  style: Record<string, unknown>;
  store: Record<string, unknown>;
};
type ScriptHandler = (metadata: Metadata, cell: ScriptCell) => void;
type Widget = { transformPivot: (target: object, handler: ScriptHandler) => void };

/** Runs a widget script, as a host app does, and draws the pivot with what it collected. */
const drawWithScript = (script: (widget: Widget) => void) => {
  const transforms: PluginConfig[] = [];
  script({
    transformPivot: (target, handler) =>
      transforms.push({ target, handler: handler as unknown as PluginConfig['handler'] }),
  });
  const { context } = createFakePivotContext();
  render(
    <CustomSisenseContextProvider context={context}>
      <PivotTable {...fakePivotProps} pivotScripts={{ transforms }} />
    </CustomSisenseContextProvider>,
  );
};

/** The cells of a drawn text, on every grid the pivot draws them in. */
const findCells = async (text: string) => {
  const contents = await screen.findAllByText(text, {}, { timeout: 4000 });
  return contents.map((content) => content.closest('td') as HTMLElement);
};

const getTextColor = (cell: HTMLElement) =>
  getComputedStyle(cell.querySelector('.table-grid__content') as Element).color;

/** The metadata of every cell a target matches. */
const getMatches = async (target: object) => {
  const matches: Metadata[] = [];
  drawWithScript((widget) => {
    widget.transformPivot(target, (metadata) => matches.push(metadata));
  });
  await findCells('Monitors');
  return matches;
};

const unique = (values: unknown[]) => [...new Set(values)].sort();

// One pixel, so that jsdom has nothing to download.
const IMAGE_URL = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

const RED = 'rgb(255, 0, 0)';

// Every transformPivot example of https://developer.sisense.com/guides/customJs/jsApiRef/widgetClass/pivot2.html,
// as it is written there. Only the names of fields and members are those of the test data.
describe('PivotTable with the script examples of the Pivot 2.0 API reference', () => {
  describe('targets', () => {
    it('combines a type and members', async () => {
      const matches = await getMatches({
        type: ['value'],
        rows: [{ dim: '[Category.Category]', members: ['Cameras', 'Monitors'] }],
      });

      expect(unique(matches.map(({ rows }) => rows?.[0].member))).toEqual(['Cameras', 'Monitors']);
      expect(matches.every(({ type }) => type.includes('value'))).toBe(true);
    });

    it('takes the full target model', async () => {
      const matches = await getMatches({
        type: ['value', 'member', 'subtotal', 'grandtotal'],
        rows: [{ title: 'Age Range' }],
        columns: [{ index: [1, 2] }],
        values: [{ dim: '[Commerce.Cost]', agg: 'sum' }],
      });

      // 3 categories x 3 age ranges x 2 conditions
      expect(
        unique(matches.map(({ rowIndex, colIndex }) => `${rowIndex}-${colIndex}`)),
      ).toHaveLength(18);
      expect(unique(matches.map(({ measure }) => measure?.title))).toEqual(['Total Cost']);
    });

    it('finds rows by index', async () => {
      const matches = await getMatches({ type: ['member'], rows: [{ index: [1, 2, 3] }] });

      // An index target also matches the field with index 0, as it does on Pivot 2.0.
      expect(unique(matches.map(({ rows }) => rows?.[rows.length - 1].title))).toEqual([
        'Age Range',
        'Category',
      ]);
    });

    it('finds rows by members', async () => {
      const matches = await getMatches({
        rows: [{ dim: '[Category.Category]', members: ['Cameras', 'Monitors'] }],
      });

      expect(unique(matches.map(({ rows }) => rows?.[0].member))).toEqual(['Cameras', 'Monitors']);
    });

    it('finds rows by title', async () => {
      const matches = await getMatches({ type: ['member'], rows: [{ title: 'Age Range' }] });

      expect(unique(matches.map(({ rows }) => rows?.[rows.length - 1].title))).toEqual([
        'Age Range',
      ]);
    });

    it.each([
      ['dimension and aggregation', { dim: '[Commerce.Revenue]', agg: 'sum' }, ['Total Revenue']],
      ['dimension and another aggregation', { dim: '[Commerce.Revenue]', agg: 'avg' }, []],
      ['title', { title: 'Total Cost' }, ['Total Cost']],
    ])('finds values by %s', async (_name, value, titles) => {
      const matches = await getMatches({ type: ['value'], values: [value] });

      expect(unique(matches.map(({ measure }) => measure?.title))).toEqual(titles);
    });

    it('finds values by index', async () => {
      const matches = await getMatches({ type: ['value'], values: [{ index: [1, 2, 3] }] });

      // The index counts the fields of every panel, as on Pivot 2.0, and not the values alone, as
      // the reference says: 0 and 1 are the rows, 2 is the column, 3 and 4 are the values.
      expect(unique(matches.map(({ measure }) => `${measure?.index} ${measure?.title}`))).toEqual([
        '3 Total Cost',
      ]);
    });
  });

  it('gives value and member cells a background color', async () => {
    drawWithScript((widget) => {
      widget.transformPivot({ type: ['value'] }, function setCellBackground(metadata, cell) {
        cell.style = cell.style || {};
        cell.style.backgroundColor = '#9A94BC';
      });
      widget.transformPivot({ type: ['member'] }, function (metadata, cell) {
        cell.style = cell.style || {};
        cell.style.backgroundColor = '#adadad';
      });
    });

    for (const cell of await findCells('Monitors')) {
      expect(cell).toHaveStyle({ backgroundColor: '#adadad' });
    }
    for (const cell of await findCells('1.11K')) {
      expect(cell).toHaveStyle({ backgroundColor: '#9A94BC' });
    }
  });

  it('sets the color of member cells', async () => {
    drawWithScript((widget) => {
      widget.transformPivot({ type: ['member'] }, function setCellColor(metadata, cell) {
        cell.style = cell.style || {};
        cell.style.color = 'red';
      });
    });

    for (const cell of await findCells('Monitors')) {
      expect(getTextColor(cell)).toBe(RED);
    }
    for (const cell of await findCells('1.11K')) {
      expect(getTextColor(cell)).not.toBe(RED);
    }
  });

  // These two write to `cell.style` without creating it.
  it.each([
    [
      'column',
      { columns: [{ dim: '[Commerce.Condition]', members: ['New'] }] },
      ({ columns }: Metadata) => columns?.[0]?.member === 'New',
    ],
    [
      'row',
      { rows: [{ dim: '[Category.Category]', members: ['Monitors'] }] },
      ({ rows }: Metadata) => rows?.[0]?.member === 'Monitors',
    ],
  ])('colors the values of one %s', async (_name, target, isExpected) => {
    const cells: [Metadata, ScriptCell][] = [];
    drawWithScript((widget) => {
      widget.transformPivot({ type: ['value'], ...target }, function handler(metadata, cell) {
        cell.style.color = 'red';
      });
      widget.transformPivot({ type: ['value'] }, (metadata, cell) => cells.push([metadata, cell]));
    });
    await findCells('Monitors');

    expect(cells.length).toBeGreaterThan(0);
    for (const [metadata, cell] of cells) {
      expect(cell.style?.color === 'red').toBe(isExpected(metadata));
    }
  });

  it('draws HTML in value cells', async () => {
    drawWithScript((widget) => {
      widget.transformPivot({ type: ['value'] }, handler);
      function handler(metadata: Metadata, cell: ScriptCell) {
        cell.contentType = 'html';
        cell.content = `<b title="${cell.content}">${cell.content}</b>`;
      }
    });

    const [content] = await screen.findAllByTitle('1.11K', {}, { timeout: 4000 });
    expect(content.tagName).toBe('B');
    expect(content).toHaveTextContent('1.11K');
  });

  it('draws a component in value cells', async () => {
    const onClick = vi.fn();
    function MyComponent(props: { text: string }) {
      return createElement('div', { style: { display: 'inline-block' } }, [
        createElement('button', { key: 'button', onClick: () => onClick(props.text) }, props.text),
      ]);
    }
    drawWithScript((widget) => {
      widget.transformPivot(
        { type: ['value'], values: [] },
        function transformCellContent(metadata, cell) {
          cell.store = cell.store || {};
          cell.store.text = cell.content;
          cell.content = MyComponent;
          cell.contentType = 'component';
        },
      );
    });

    const [button] = await screen.findAllByRole('button', { name: '1.11K' }, { timeout: 4000 });
    await userEvent.click(button);

    expect(onClick).toHaveBeenCalledWith('1.11K');
  });

  // The reference leaves out the content type here, and misspells `props.domReadyDefer`.
  it('draws an image that tells when it is loaded', async () => {
    const promises: Promise<void>[] = [];
    function CustomImage(props: { imageUrl: string; domReadyDefer: { resolve: () => void } }) {
      return createElement('img', {
        alt: 'custom',
        src: props.imageUrl,
        onLoad: props.domReadyDefer.resolve,
      });
    }
    drawWithScript((widget) => {
      widget.transformPivot({}, (metadata, cell) => {
        cell.content = CustomImage;
        cell.contentType = 'component';
        cell.store = cell.store || {};
        const domReadyDefer: Record<string, unknown> = {};
        const promise = new Promise<void>((resolve, reject) => {
          domReadyDefer.resolve = resolve;
          domReadyDefer.reject = reject;
        });
        domReadyDefer.promise = promise;
        promises.push(promise);
        cell.store.domReadyDefer = domReadyDefer;
        cell.store.imageUrl = IMAGE_URL;
      });
    });

    const images = await screen.findAllByAltText('custom', {}, { timeout: 4000 });
    expect(images[0]).toHaveAttribute('src', IMAGE_URL);
    images.forEach((image) => fireEvent.load(image));

    await expect(Promise.race(promises)).resolves.toBeDefined();
  });
});
