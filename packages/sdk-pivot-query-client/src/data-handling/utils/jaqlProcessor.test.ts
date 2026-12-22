import { JaqlPanel, JaqlRequest, SortDetails } from '../../data-load/types.js';
import { JaqlDataType } from '../constants.js';
import jaqlProcessor from './jaqlProcessor.js';

const sortDetailsOfColumn: SortDetails = { field: 0, dir: 'asc', measurePath: {} } as SortDetails;

const panelOf = (jaql: Partial<JaqlPanel['jaql']>): JaqlPanel =>
  ({
    jaql: { title: 'Column', dim: '[T.C]', ...jaql },
    panel: 'rows',
    field: { index: 0 },
  } as JaqlPanel);

const datatypeOf = (panel: JaqlPanel) =>
  jaqlProcessor.mapWidgetJaqlToSimpleSortingSettings([panel], sortDetailsOfColumn, {})?.datatype;

describe('mapWidgetJaqlToSimpleSortingSettings', () => {
  it('sorts a calculated dimension without a datatype as text', () => {
    expect(datatypeOf(panelOf({ type: 'calculated_dimension' }))).toBe(JaqlDataType.TEXT);
  });

  it('keeps the datatype a calculated dimension carries', () => {
    expect(
      datatypeOf(panelOf({ type: 'calculated_dimension', datatype: JaqlDataType.NUMERIC })),
    ).toBe(JaqlDataType.NUMERIC);
  });

  it('keeps the datatype of any other column', () => {
    expect(datatypeOf(panelOf({ datatype: JaqlDataType.DATETIME }))).toBe(JaqlDataType.DATETIME);
  });

  it('gives no datatype to any other column without one', () => {
    expect(datatypeOf(panelOf({}))).toBeUndefined();
  });
});

describe('mapWidgetJaqlToComplexSortingSettings', () => {
  const rowPanel = (index: number): JaqlPanel =>
    ({
      jaql: { title: `Row ${index}`, dim: `[T.R${index}]` },
      panel: 'rows',
      field: { index },
    } as JaqlPanel);

  const datatypesOf = (valueJaql: Partial<JaqlPanel['jaql']>) => {
    const valuePanel = {
      jaql: { title: 'Value', dim: '[T.V]', ...valueJaql },
      panel: 'measures',
      field: { index: 2 },
    } as JaqlPanel;
    const jaql = { metadata: [rowPanel(0), rowPanel(1), valuePanel] } as JaqlRequest;
    const sortDetails = { field: 2, dir: 'asc', measurePath: {} } as SortDetails;
    return jaqlProcessor
      .mapWidgetJaqlToComplexSortingSettings(jaql, sortDetails)
      .map((item) => item.datatype);
  };

  it('sorts by a calculated dimension without a datatype as text', () => {
    expect(datatypesOf({ type: 'calculated_dimension' })).toEqual([
      JaqlDataType.TEXT,
      JaqlDataType.TEXT,
    ]);
  });

  it('keeps the datatype of any other value column', () => {
    expect(datatypesOf({ datatype: JaqlDataType.NUMERIC })).toEqual([
      JaqlDataType.NUMERIC,
      JaqlDataType.NUMERIC,
    ]);
  });
});
