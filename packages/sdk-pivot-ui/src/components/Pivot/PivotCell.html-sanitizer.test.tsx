import { TreeNodeMetadata } from '@sisense/sdk-pivot-query-client';
import { render } from '@testing-library/react';

import { PivotTreeNode } from '../../data-handling';
import PivotCell, { PivotCellProps } from './PivotCell';

const PAYLOAD = '<img src="x" onerror="window.__pivotCellXss=1"><b>Row 0</b>';
const HOST_SANITIZED = '<b>Row 0</b><i>by the host</i>';

const cellProps: PivotCellProps = {
  isDataCell: false,
  treeNode: { value: 'Row 0', content: PAYLOAD } as PivotTreeNode,
  measure: () => {},
  rowIndex: 1,
  columnIndex: 0,
  fixedWidth: false,
  tdComponent: 'td',
  styleObj: {},
  allowHtml: true,
  onSortingSettingsChanged: (
    _treeNode: PivotTreeNode | undefined,
    _metadata: TreeNodeMetadata | undefined,
    _cell: PivotCell,
  ) => {},
};

const renderCell = (props: Partial<PivotCellProps>) =>
  render(
    <table>
      <tbody>
        <tr>
          <PivotCell {...cellProps} {...props} />
        </tr>
      </tbody>
    </table>,
  );

describe('PivotCell host htmlSanitizer', () => {
  it('renders cell HTML through the host sanitizer in place of DOMPurify', () => {
    const htmlSanitizer = vi.fn(() => HOST_SANITIZED);

    const { container } = renderCell({ sanitizeHtml: true, htmlSanitizer });

    expect(htmlSanitizer).toHaveBeenCalledWith(PAYLOAD);
    expect(container.querySelector('i')?.textContent).toBe('by the host');
    expect(container.querySelector('img')).toBeNull();
  });

  it('lets the host decide not to sanitize', () => {
    const { container } = renderCell({ sanitizeHtml: true, htmlSanitizer: (html) => html });

    expect(container.querySelector('img')?.getAttribute('onerror')).toBe('window.__pivotCellXss=1');
  });

  it('sanitizes with DOMPurify when the host passes no sanitizer', () => {
    const { container } = renderCell({ sanitizeHtml: true });

    expect(container.querySelector('img')).not.toBeNull();
    expect(container.querySelector('[onerror]')).toBeNull();
    expect(container.querySelector('b')?.textContent).toBe('Row 0');
  });

  it('sanitizes a cell already on screen with a sanitizer given later', () => {
    const { container, rerender } = renderCell({});
    expect(container.querySelector('[onerror]')).not.toBeNull();

    rerender(
      <table>
        <tbody>
          <tr>
            <PivotCell {...cellProps} htmlSanitizer={() => HOST_SANITIZED} />
          </tr>
        </tbody>
      </table>,
    );

    expect(container.querySelector('[onerror]')).toBeNull();
    expect(container.querySelector('i')?.textContent).toBe('by the host');
  });
});
