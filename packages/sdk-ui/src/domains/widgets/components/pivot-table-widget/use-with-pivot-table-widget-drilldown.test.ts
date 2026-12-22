import { type Attribute, createAttribute } from '@sisense/sdk-data';
import { act, renderHook, waitFor } from '@testing-library/react';

import type {
  DataOptionLocation,
  DrilldownSelection,
  MenuItemSection,
  PivotTableDataPoint,
} from '@/types.js';

import type { PivotTableWidgetProps } from './types';
import { useWithPivotTableWidgetDrilldown } from './use-with-pivot-table-widget-drilldown.js';

const { openMenuMock, getHierarchiesMock } = vi.hoisted(() => ({
  openMenuMock: vi.fn(),
  getHierarchiesMock: vi.fn(),
}));

vi.mock('@/infra/contexts/menu-provider/hooks/use-menu.js', () => ({
  useMenu: () => ({ openMenu: openMenuMock }),
}));

vi.mock('../../../drilldown/hooks/use-hierarchies-loader.js', () => ({
  useHierarchiesLoader: () => ({ getHierarchies: getHierarchiesMock }),
}));

const ageRange = createAttribute({
  name: 'Age Range',
  type: 'text-attribute',
  expression: '[Commerce.Age Range]',
});

const gender = createAttribute({
  name: 'Gender',
  type: 'text-attribute',
  expression: '[Commerce.Gender]',
});

const category = createAttribute({
  name: 'Category',
  type: 'text-attribute',
  expression: '[Commerce.Category]',
});

const dataOptions = { rows: [ageRange, gender], columns: [], values: [] };

const ageRangeSelections: DrilldownSelection[] = [
  { points: [{ categoryValue: '0-18' }], nextDimension: category },
];

const genderSelections: DrilldownSelection[] = [
  { points: [{ categoryValue: 'Male' }], nextDimension: category },
];

type HookProps = {
  propsToExtend: PivotTableWidgetProps;
  onDrilldownSelectionsChange?: (
    target: Attribute | DataOptionLocation,
    selections: DrilldownSelection[],
  ) => void;
};

const renderDrilldownHook = (initialProps: HookProps) =>
  renderHook((props: HookProps) => useWithPivotTableWidgetDrilldown(props), { initialProps });

const rowPoint = (dataOptionIndex: number, value: string): PivotTableDataPoint => ({
  isDataCell: true,
  isCaptionCell: false,
  isTotalCell: false,
  entries: {
    rows: [
      {
        dataOption: dataOptionIndex === 0 ? ageRange : gender,
        dataOptionLocation: { dataOptionName: 'rows', dataOptionIndex },
        value,
      },
    ],
  },
});

const lastOpenedMenuSections = (): MenuItemSection[] =>
  (openMenuMock.mock.lastCall?.[0] as { itemSections: MenuItemSection[] }).itemSections;

describe('useWithPivotTableWidgetDrilldown', () => {
  beforeEach(() => {
    openMenuMock.mockClear();
    getHierarchiesMock.mockReset();
    getHierarchiesMock.mockResolvedValue([]);
  });

  it('drills the data option the initial drilldown target points at', () => {
    const { result } = renderDrilldownHook({
      propsToExtend: {
        dataSource: 'Sample ECommerce',
        dataOptions,
        drilldownOptions: {
          drilldownTarget: ageRange,
          drilldownSelections: ageRangeSelections,
          drilldownPaths: [category],
        },
      },
    });

    expect(result.current.propsWithDrilldown.dataOptions.rows).toEqual([category, gender]);
  });

  it('derives the drilled data option again when the drilldown target changes', () => {
    const { result, rerender } = renderDrilldownHook({
      propsToExtend: {
        dataSource: 'Sample ECommerce',
        dataOptions,
        drilldownOptions: {
          drilldownTarget: ageRange,
          drilldownSelections: ageRangeSelections,
          drilldownPaths: [category],
        },
      },
    });

    rerender({
      propsToExtend: {
        dataSource: 'Sample ECommerce',
        dataOptions,
        drilldownOptions: {
          drilldownTarget: gender,
          drilldownSelections: genderSelections,
          drilldownPaths: [category],
        },
      },
    });

    expect(result.current.propsWithDrilldown.dataOptions.rows).toEqual([ageRange, category]);
  });

  it('keeps the drilled data option when the drilldown options are removed', () => {
    const { result, rerender } = renderDrilldownHook({
      propsToExtend: {
        dataSource: 'Sample ECommerce',
        dataOptions,
        drilldownOptions: {
          drilldownTarget: gender,
          drilldownSelections: genderSelections,
          drilldownPaths: [category],
        },
      },
    });

    rerender({
      propsToExtend: {
        dataSource: 'Sample ECommerce',
        dataOptions: { ...dataOptions },
        drilldownOptions: { drilldownPaths: [category] },
      },
    });
    // Gender stays the only data option that can be drilled
    act(() => {
      result.current.propsWithDrilldown.onDataPointContextMenu?.(
        rowPoint(0, '0-18'),
        new MouseEvent('contextmenu'),
      );
    });

    // The handler loads hierarchies synchronously before anything else it awaits
    expect(getHierarchiesMock).not.toHaveBeenCalled();
    expect(openMenuMock).not.toHaveBeenCalled();
  });

  it("calls the widget's own context menu handler next to the drilldown one", () => {
    const onDataPointContextMenu = vi.fn();
    const { result } = renderDrilldownHook({
      propsToExtend: {
        dataSource: 'Sample ECommerce',
        dataOptions,
        drilldownOptions: { drilldownPaths: [category] },
        onDataPointContextMenu,
      },
    });
    const point: PivotTableDataPoint = { ...rowPoint(0, '0-18'), isDataCell: false };
    const event = new MouseEvent('contextmenu');

    act(() => {
      result.current.propsWithDrilldown.onDataPointContextMenu?.(point, event);
    });

    expect(onDataPointContextMenu).toHaveBeenCalledTimes(1);
    expect(onDataPointContextMenu).toHaveBeenCalledWith(point, event);
    // The handler loads hierarchies synchronously before anything else it awaits
    expect(getHierarchiesMock).not.toHaveBeenCalled();
    expect(openMenuMock).not.toHaveBeenCalled();
  });

  it('reports the right-clicked data option as the target of the first drilldown', async () => {
    const onDrilldownSelectionsChange = vi.fn();
    const { result } = renderDrilldownHook({
      propsToExtend: {
        dataSource: 'Sample ECommerce',
        dataOptions,
        drilldownOptions: { drilldownPaths: [category] },
      },
      onDrilldownSelectionsChange,
    });

    act(() => {
      result.current.propsWithDrilldown.onDataPointContextMenu?.(
        rowPoint(1, 'Male'),
        new MouseEvent('contextmenu'),
      );
    });

    await waitFor(() => expect(openMenuMock).toHaveBeenCalled());
    const drillSection = lastOpenedMenuSections().find((section) => section.items?.length);
    act(() => {
      drillSection?.items?.find((item) => item.caption === category.name)?.onClick?.();
    });

    expect(onDrilldownSelectionsChange).toHaveBeenCalledWith(
      { dataOptionName: 'rows', dataOptionIndex: 1 },
      [expect.objectContaining({ nextDimension: category })],
    );
    expect(result.current.propsWithDrilldown.dataOptions.rows).toEqual([ageRange, category]);
  });

  it('opens no drilldown menu for a data option other than the drilled one', () => {
    const { result } = renderDrilldownHook({
      propsToExtend: {
        dataSource: 'Sample ECommerce',
        dataOptions,
        drilldownOptions: {
          drilldownTarget: gender,
          drilldownSelections: genderSelections,
          drilldownPaths: [category],
        },
      },
    });

    act(() => {
      result.current.propsWithDrilldown.onDataPointContextMenu?.(
        rowPoint(0, '0-18'),
        new MouseEvent('contextmenu'),
      );
    });

    // The handler loads hierarchies synchronously before anything else it awaits
    expect(getHierarchiesMock).not.toHaveBeenCalled();
    expect(openMenuMock).not.toHaveBeenCalled();
  });

  it('drills only the data option a changed drilldown target points at', () => {
    const { result, rerender } = renderDrilldownHook({
      propsToExtend: {
        dataSource: 'Sample ECommerce',
        dataOptions,
        drilldownOptions: {
          drilldownTarget: ageRange,
          drilldownSelections: ageRangeSelections,
          drilldownPaths: [category],
        },
      },
    });
    rerender({
      propsToExtend: {
        dataSource: 'Sample ECommerce',
        dataOptions,
        drilldownOptions: {
          drilldownTarget: gender,
          drilldownSelections: genderSelections,
          drilldownPaths: [category],
        },
      },
    });

    act(() => {
      result.current.propsWithDrilldown.onDataPointContextMenu?.(
        rowPoint(0, '0-18'),
        new MouseEvent('contextmenu'),
      );
    });

    // The handler loads hierarchies synchronously before anything else it awaits
    expect(getHierarchiesMock).not.toHaveBeenCalled();
    expect(openMenuMock).not.toHaveBeenCalled();
  });
});
