import { render } from '@testing-library/react';

import { tableType } from './constants';
import { PivotTable } from './PivotTable';

// The inner tables render the cells; here only the props they get from PivotTable matter.
const innerTableSanitizers = new Map<string, unknown>();
const innerTableSanitizeHtml = new Map<string, boolean | undefined>();
vi.mock('./PivotInnerTable.js', async () => {
  const ReactModule = await import('react');
  class PivotInnerTable extends ReactModule.PureComponent<{
    type: string;
    htmlSanitizer?: (html: string) => string;
    sanitizeHtml?: boolean;
  }> {
    render() {
      innerTableSanitizers.set(this.props.type, this.props.htmlSanitizer);
      innerTableSanitizeHtml.set(this.props.type, this.props.sanitizeHtml);
      return null;
    }
  }
  return { PivotInnerTable };
});

const tableProps = {
  width: 400,
  height: 200,
  scrollBarsMargin: 9,
  isFixedEnabled: true,
  allowHtml: true,
  onSortingSettingsChanged: () => {},
};

const ALL_TABLES = [tableType.DATA, tableType.ROWS, tableType.COLUMNS, tableType.CORNER];

describe('PivotTable host htmlSanitizer', () => {
  beforeEach(() => {
    innerTableSanitizers.clear();
  });

  it('gives the sanitizer to the data table and to the row, column-header and corner clones', () => {
    const htmlSanitizer = (html: string) => html;

    render(<PivotTable {...tableProps} htmlSanitizer={htmlSanitizer} />);

    expect([...innerTableSanitizers.keys()].sort()).toEqual([...ALL_TABLES].sort());
    ALL_TABLES.forEach((type) => {
      expect(innerTableSanitizers.get(type)).toBe(htmlSanitizer);
    });
  });

  it('re-renders every inner table with a sanitizer given after the first render', () => {
    const { rerender } = render(<PivotTable {...tableProps} />);
    const htmlSanitizer = (html: string) => html;

    rerender(<PivotTable {...tableProps} htmlSanitizer={htmlSanitizer} />);

    ALL_TABLES.forEach((type) => {
      expect(innerTableSanitizers.get(type)).toBe(htmlSanitizer);
    });
  });
});

describe('PivotTable sanitizeHtml', () => {
  beforeEach(() => {
    innerTableSanitizeHtml.clear();
  });

  it('re-renders every inner table when only sanitizeHtml turns on after the first render', () => {
    const { rerender } = render(<PivotTable {...tableProps} sanitizeHtml={false} />);
    ALL_TABLES.forEach((type) => {
      expect(innerTableSanitizeHtml.get(type)).toBe(false);
    });

    rerender(<PivotTable {...tableProps} sanitizeHtml={true} />);

    expect([...innerTableSanitizeHtml.keys()].sort()).toEqual([...ALL_TABLES].sort());
    ALL_TABLES.forEach((type) => {
      expect(innerTableSanitizeHtml.get(type)).toBe(true);
    });
  });
});
