import { act } from 'react';

import { createAttribute } from '@sisense/sdk-data';
import { renderHook } from '@testing-library/react';

import { defined } from '@/__test-helpers__/defined';
import type { OpenMenuFn } from '@/infra/contexts/menu-provider/types';

import { useDrilldown } from './use-drilldown.js';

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

const openMenuMock = vi.fn<OpenMenuFn>();

describe('useDrilldown', () => {
  beforeEach(() => {
    openMenuMock.mockClear();
  });

  it('should return correct initial drilldown props', () => {
    const { result } = renderHook(() =>
      useDrilldown({
        initialDrilldownSelections: [
          {
            points: [
              {
                categoryValue: 'Male',
              },
            ],
            nextDimension: category,
          },
        ],
        initialDimension: gender,
        openMenu: openMenuMock,
      }),
    );

    const { drilldownDimension, drilldownFilters, breadcrumbs, openDrilldownMenu } = result.current;
    expect(drilldownDimension).toStrictEqual(category);
    expect(drilldownFilters).toMatchObject([{ attribute: gender, members: ['Male'] }]);
    expect(breadcrumbs).toBeDefined();
    expect(openDrilldownMenu).toBeInstanceOf(Function);
  });

  it('should open menu by running openDrilldownMenu', () => {
    const menuPosition = {
      left: 10,
      top: 20,
    };
    const { result } = renderHook(() =>
      useDrilldown({
        initialDrilldownSelections: [
          {
            points: [
              {
                categoryValue: 'Male',
              },
            ],
            nextDimension: category,
          },
        ],
        initialDimension: gender,
        openMenu: openMenuMock,
      }),
    );

    const { openDrilldownMenu } = result.current;

    act(() => openDrilldownMenu(menuPosition, [], [ageRange]));

    const lastCall = openMenuMock.mock.lastCall;

    expect(lastCall).toBeDefined();

    const [menu] = defined(lastCall, 'openMenu call');
    expect(menu.position).toStrictEqual(menuPosition);
    expect(menu.itemSections[0].id).toBe('drilldown-chart-points-selection');
    expect(menu.itemSections[1].id).toBe('drilldown-drill-directions');
    expect(defined(menu.itemSections[1].items, 'drill direction items')[0].caption).toBe(
      ageRange.name,
    );
  });

  it('should not include drill section when no drill targets exist', () => {
    const menuPosition = {
      left: 10,
      top: 20,
    };
    const { result } = renderHook(() =>
      useDrilldown({
        initialDrilldownSelections: [
          {
            points: [
              {
                categoryValue: 'Male',
              },
            ],
            nextDimension: category,
          },
        ],
        initialDimension: gender,
        openMenu: openMenuMock,
      }),
    );

    const { openDrilldownMenu } = result.current;

    act(() => openDrilldownMenu(menuPosition, [], []));

    const lastCall = openMenuMock.mock.lastCall;
    expect(lastCall).toBeDefined();

    const [menu] = defined(lastCall, 'openMenu call');
    expect(menu.position).toStrictEqual(menuPosition);
    expect(menu.itemSections).toHaveLength(1);
    expect(menu.itemSections[0].id).toBe('drilldown-chart-points-selection');
  });

  it('should make selection via menu item', () => {
    const onDrilldownSelectionsChange =
      vi.fn<NonNullable<Parameters<typeof useDrilldown>[0]['onDrilldownSelectionsChange']>>();
    const menuPosition = {
      left: 10,
      top: 20,
    };
    const params = {
      initialDrilldownSelections: [
        {
          points: [
            {
              categoryValue: 'Male',
            },
          ],
          nextDimension: category,
        },
      ],
      initialDimension: gender,
      openMenu: openMenuMock,
      onDrilldownSelectionsChange,
    };
    const { result } = renderHook(() => useDrilldown(params));

    const { openDrilldownMenu } = result.current;

    act(() =>
      openDrilldownMenu(
        menuPosition,
        [
          {
            categoryValue: 'Cell Phones',
          },
        ],
        [ageRange],
      ),
    );

    const lastCall = openMenuMock.mock.lastCall;
    expect(lastCall).toBeDefined();

    const [menu] = defined(lastCall, 'openMenu call');
    const drillItems = defined(menu.itemSections[1].items, 'drill direction items');
    act(() => defined(drillItems[0].onClick, 'drill direction onClick')());

    const lastCallDrilldown = onDrilldownSelectionsChange.mock.lastCall;
    expect(lastCallDrilldown).toBeDefined();

    const [selections] = defined(lastCallDrilldown, 'onDrilldownSelectionsChange call');
    expect(selections[0]).toMatchObject(params.initialDrilldownSelections[0]);
    expect(selections[1]).toMatchObject({
      points: [
        {
          categoryValue: 'Cell Phones',
        },
      ],
      nextDimension: ageRange,
    });
  });
});
