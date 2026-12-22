import { render } from '@testing-library/react';

import { PivotDataNode } from '../../data-handling/types.js';
import { TableSize } from '../../sizing/TableSize.js';
import { DATABAR_BAR, DATABAR_INNER, DATABAR_SHOW } from './classes.js';
import { DataBar } from './DataBar.js';

const renderDataBar = (value: string, min: number, max: number): HTMLElement => {
  const tableSize = {
    on: () => {},
    off: () => {},
    getDataBars: () => ({ colsWidth: [100], minMaxs: [[min, max]] }),
  } as unknown as TableSize;
  const dataNode = { value } as PivotDataNode;
  const { container } = render(
    <DataBar columnIndex={0} tableSize={tableSize} dataNode={dataNode} />,
  );
  return container.firstElementChild as HTMLElement;
};

describe('DataBar', () => {
  it('renders no track and no bar when min equals max (single-row result)', () => {
    const node = renderDataBar('7.3', 7.3, 7.3);

    expect(node.querySelector(`.${DATABAR_INNER}`)).toBeNull();
    expect(node.querySelector(`.${DATABAR_BAR}`)).toBeNull();
    expect(node.classList.contains(DATABAR_SHOW)).toBe(false);
  });

  it('renders no track and no bar for a zero value', () => {
    const node = renderDataBar('0', 0, 10);

    expect(node.querySelector(`.${DATABAR_INNER}`)).toBeNull();
    expect(node.querySelector(`.${DATABAR_BAR}`)).toBeNull();
  });

  it('renders a positioned bar when min and max differ', () => {
    const node = renderDataBar('44', 10, 110);
    const bar = node.querySelector<HTMLElement>(`.${DATABAR_BAR}`);

    expect(node.querySelector(`.${DATABAR_INNER}`)).not.toBeNull();
    expect(bar).not.toBeNull();
    expect(bar?.style.left).toBe('0%');
    expect(bar?.style.width).toBe('34%');
    expect(node.classList.contains(DATABAR_SHOW)).toBe(true);
  });
});
