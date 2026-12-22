import { useCallback, useState } from 'react';

import type { CellItem, PluginConfig } from '@sisense/sdk-pivot-query-client';

import {
  createFakePivotContext,
  fakePivotProps,
} from '../domains/visualizations/components/pivot-table/__test-helpers__/fake-pivot-app';
import type { PivotScriptCellEvent } from '../domains/visualizations/components/pivot-table/pivot-scripts';
import { PivotTable } from '../domains/visualizations/components/pivot-table/pivot-table';
import { CustomSisenseContextProvider } from '../infra/contexts/sisense-context/custom-sisense-context-provider';
import type { PivotTableProps } from '../props';

const { context } = createFakePivotContext();

const Pivot = (props: Partial<PivotTableProps>) => (
  <CustomSisenseContextProvider context={context}>
    <PivotTable {...fakePivotProps} styleOptions={{ width: 1100, height: 520 }} {...props} />
  </CustomSisenseContextProvider>
);

/**
 * The examples of the Pivot 2.0 JavaScript API reference
 * (https://developer.sisense.com/guides/customJs/jsApiRef/widgetClass/pivot2.html), given to the
 * pivot the way a host app passes its widget scripts. The data is in memory, so no Sisense
 * instance is needed.
 */
export default {
  title: 'Table/PivotTable scripts',
  component: PivotTable,
  render: (args: Partial<PivotTableProps>) => <Pivot {...args} />,
  // Every story holds its own handlers, which the controls cannot edit.
  parameters: { controls: { disable: true } },
};

const createStory = (args: Partial<PivotTableProps>) => ({ args });

const transform = (
  target: PluginConfig['target'],
  change: (cell: CellItem) => void,
): PluginConfig => ({ target, handler: (_metadata, cell) => change(cell) });

const paint = (color: string) => (cell: CellItem) => {
  cell.style = { ...cell.style, backgroundColor: color };
};

export const WithoutScripts = createStory({});

export const ValueBackground = createStory({
  pivotScripts: { transforms: [transform({ type: ['value'] }, paint('lightyellow'))] },
});

export const MemberTextColor = createStory({
  pivotScripts: {
    transforms: [
      transform({ type: ['member'], rows: [{ title: ['Category'] }] }, (cell) => {
        cell.style = { ...cell.style, color: 'crimson', fontWeight: 'bold' };
      }),
    ],
  },
});

export const SpecificColumn = createStory({
  pivotScripts: {
    transforms: [
      transform(
        {
          type: ['value'],
          columns: [{ dim: '[Commerce.Condition]', members: ['New'] }],
          values: [{ title: ['Total Cost'] }],
        },
        paint('lightblue'),
      ),
    ],
  },
});

export const SpecificRow = createStory({
  pivotScripts: {
    transforms: [
      transform(
        {
          type: ['member', 'value'],
          rows: [{ dim: '[Category.Category]', members: ['Monitors'] }],
        },
        paint('lightgreen'),
      ),
    ],
  },
});

export const Totals = createStory({
  pivotScripts: {
    transforms: [
      transform({ type: ['subtotal'] }, paint('moccasin')),
      transform({ type: ['grandtotal'] }, paint('lightsalmon')),
    ],
  },
});

export const HtmlContent = createStory({
  pivotScripts: {
    transforms: [
      transform({ type: ['member'], rows: [{ title: ['Category'] }] }, (cell) => {
        cell.contentType = 'html';
        cell.content = `<b title="${cell.content}">★ ${cell.content}</b>`;
      }),
    ],
  },
});

const Counter = ({ label }: { label: string }) => {
  const [count, setCount] = useState(0);
  const increment = useCallback(() => setCount((previous) => previous + 1), []);
  return (
    <button onClick={increment}>
      {label}: {count}
    </button>
  );
};

export const ComponentContent = createStory({
  pivotScripts: {
    transforms: [
      transform(
        { type: ['member'], rows: [{ dim: '[Category.Category]', members: ['Monitors'] }] },
        (cell) => {
          cell.contentType = 'component';
          cell.store = { label: cell.content };
          // A transform sets the component itself as the content.
          cell.content = Counter as unknown as string;
        },
      ),
    ],
  },
});

export const GlobalStyles = createStory({
  pivotScripts: { globalStyles: { color: 'seagreen', fontSize: 16, backgroundColor: 'ivory' } },
});

export const GlobalBorders = createStory({
  pivotScripts: { globalStyles: { borderWidth: 3, borderColor: 'seagreen' } },
});

export const EveryPage = createStory({
  styleOptions: { width: 1100, height: 400, rowsPerPage: 3 },
  pivotScripts: { transforms: [transform({ type: ['value'] }, paint('lightyellow'))] },
});

const CellEventsStory = () => {
  const [events, setEvents] = useState<string[]>([]);
  const report = useCallback((name: string, { metadata, cell }: PivotScriptCellEvent) => {
    const line = `${name}: ${metadata?.type.join(' ')} ${cell?.content}`;
    setEvents((previous) => [line, ...previous].slice(0, 8));
  }, []);
  const onClick = useCallback(
    (event: PivotScriptCellEvent) => report(event.domEvent.type, event),
    [report],
  );
  const onEnter = useCallback((event: PivotScriptCellEvent) => report('enter', event), [report]);
  const onLeave = useCallback((event: PivotScriptCellEvent) => report('leave', event), [report]);
  return (
    <>
      <Pivot onPivotCellClick={onClick} onPivotCellEnter={onEnter} onPivotCellLeave={onLeave} />
      <pre>{events.join('\n')}</pre>
    </>
  );
};

export const CellEvents = { render: () => <CellEventsStory /> };
