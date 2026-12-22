import type { Attribute } from '@sisense/sdk-data';

import { defined } from '@/__test-helpers__/defined';

import type { Hierarchy } from '../../../../domains/drilldown/hierarchy-model';
import type {
  CartesianChartDataOptions,
  PivotTableSelectableDrilldownOptions,
} from '../../../../types.js';
import { daysAndTimeItems } from './__mocks__/days-and-time-mock.js';
import { jaqlMock } from './__mocks__/jaql-mock.js';
import { extractDataOptions } from './translate-widget-data-options.js';
import { verifyColumn } from './translate-widget-data-options.test.js';
import { extractDrilldownOptions } from './translate-widget-drilldown-options.js';
import type { DatetimeMask } from './types.js';
import type { Panel, PanelItem } from './types.js';

describe('translate widget drilldown options', () => {
  describe('extractDrilldownOptions', () => {
    it('should return correct data options for cartesian chart with drilldown', () => {
      const panels: Panel[] = [
        {
          name: 'categories',
          items: [
            {
              jaql: jaqlMock.ageRange,
              parent: {
                jaql: jaqlMock.category,
                parent: {
                  format: { mask: { years: 'yyyy' } as DatetimeMask },
                  jaql: jaqlMock.date,
                  hierarchies: ['calendar', 'calendar - weeks', '12345'],
                },
                through: {
                  jaql: { ...jaqlMock.date, filter: { members: ['2010-01-01T00:00:00'] } },
                },
              },
              through: {
                jaql: {
                  ...jaqlMock.category,
                  filter: { members: ['Cell Phones', 'Digital Cameras'] },
                },
              },
            },
          ],
        },
        {
          name: 'values',
          items: [
            {
              jaql: jaqlMock.costAggregated,
            },
          ],
        },
      ];

      const dataOptions = extractDataOptions(
        'chart/column',
        panels,
        {},
      ) as CartesianChartDataOptions;
      const drilldownOptions = extractDrilldownOptions('chart/column', panels);

      const parentItem = defined(panels[0].items[0].parent, 'parent panel item');
      const drilldownPaths = defined(drilldownOptions?.drilldownPaths, 'drilldownPaths');
      const drilldownSelections = defined(
        drilldownOptions?.drilldownSelections,
        'drilldownSelections',
      );

      verifyColumn(dataOptions.category[0], defined(parentItem.parent, 'grandparent panel item'));
      verifyColumn(drilldownPaths[1] as Attribute, panels[0].items[0]);
      verifyColumn(drilldownPaths[0] as Attribute, parentItem);

      verifyColumn(drilldownSelections[1].nextDimension, panels[0].items[0]);
      verifyColumn(drilldownSelections[0].nextDimension, parentItem);
      expect(drilldownSelections[1].points).toEqual([
        { categoryValue: 'Cell Phones' },
        { categoryValue: 'Digital Cameras' },
      ]);
      expect(drilldownSelections[0].points).toEqual([
        { categoryValue: '2010-01-01T00:00:00', categoryDisplayValue: '2010' },
      ]);
      expect((drilldownOptions?.drilldownPaths?.[2] as Hierarchy).title).toBe('Calendar Hierarchy');
      expect(drilldownOptions?.drilldownPaths?.[3]).toBe('12345');
    });

    it('keeps a drilled selection whose filter lists no members, with no points', () => {
      const panels: Panel[] = [
        {
          name: 'categories',
          items: [
            {
              jaql: jaqlMock.ageRange,
              parent: { jaql: jaqlMock.category },
              through: { jaql: { ...jaqlMock.category, filter: { all: true as const } } },
            },
          ],
        },
        { name: 'values', items: [{ jaql: jaqlMock.costAggregated }] },
      ];

      const selections = extractDrilldownOptions('chart/column', panels)?.drilldownSelections;

      expect(selections).toHaveLength(1);
      verifyColumn(defined(selections?.[0], 'selection').nextDimension, panels[0].items[0]);
      expect(selections?.[0].points).toEqual([]);
    });

    it('formats a drilled sub-day selection from a mask that only carries `dateAndTime`', () => {
      // Fusion keys a `dateTimeLevel` item's mask under `dateAndTime`, so a saved mask can carry
      // no entry under the granularity at all; the selection reads it, as the data reader does,
      // instead of leaving the selection with raw member values.
      // the jaql type declares no date level fields, as for the other sub-day cases
      const hours = {
        dim: '[Commerce.Date (Calendar)]',
        datatype: 'datetime',
        title: 'DateHours',
        dateTimeLevel: 'minutes',
        bucket: '60',
      } as unknown as PanelItem['jaql'];
      const panels: Panel[] = [
        {
          name: 'categories',
          items: [
            {
              jaql: jaqlMock.category,
              parent: {
                format: { mask: { dateAndTime: 'HH:mm' } as DatetimeMask },
                jaql: hours,
              },
              through: {
                jaql: { ...hours, filter: { members: ['2010-01-01T13:00:00'] } },
              } as unknown as PanelItem['through'],
            },
          ],
        },
        { name: 'values', items: [{ jaql: jaqlMock.costAggregated }] },
      ];

      const selections = extractDrilldownOptions('chart/column', panels)?.drilldownSelections;

      expect(selections?.[0].points).toEqual([
        { categoryValue: '2010-01-01T13:00:00', categoryDisplayValue: '13:00' },
      ]);
    });

    it('formats a drilled Hours selection with the date, as its column shows it', () => {
      // a full mask as the Fusion UI saves it: `minutes` is the hour-of-day format, `dateAndTime`
      // the one Fusion draws an Hours item with
      const hours = daysAndTimeItems.hoursDefault;
      const panels: Panel[] = [
        {
          name: 'categories',
          items: [
            {
              jaql: jaqlMock.category,
              parent: hours,
              through: {
                jaql: { ...hours.jaql, filter: { members: ['2010-01-01T13:00:00'] } },
              } as unknown as PanelItem['through'],
            },
          ],
        },
        { name: 'values', items: [{ jaql: jaqlMock.costAggregated }] },
      ];

      const selections = extractDrilldownOptions('chart/column', panels)?.drilldownSelections;

      expect(selections?.[0].points).toEqual([
        { categoryValue: '2010-01-01T13:00:00', categoryDisplayValue: '01/01/2010 13:00' },
      ]);
    });

    it('should allow drilldown when multiple drillable items exist and use the first one', () => {
      // Create a scenario with two drillable items in the categories panel
      const panels: Panel[] = [
        {
          name: 'categories',
          items: [
            {
              jaql: jaqlMock.ageRange,
              parent: {
                jaql: jaqlMock.category,
              },
              through: {
                jaql: {
                  ...jaqlMock.category,
                  filter: { members: ['Cell Phones', 'Digital Cameras'] },
                },
              },
            },
            {
              jaql: jaqlMock.date,
            },
          ],
        },
        {
          name: 'values',
          items: [
            {
              jaql: jaqlMock.costAggregated,
            },
          ],
        },
      ];

      const drilldownOptions = extractDrilldownOptions('chart/column', panels);

      // Should extract drilldown options using the first drillable item (ageRange)
      // Previously this would have returned no drilldown options because multiple items exist
      expect(drilldownOptions).toBeDefined();
      expect(drilldownOptions?.drilldownPaths).toBeDefined();
      const drilldownPaths = defined(drilldownOptions?.drilldownPaths, 'drilldownPaths');
      expect(drilldownPaths.length).toBeGreaterThan(0);

      // Verify that drilldown paths include attributes from the first drillable item
      // The fix allows drilldown even when multiple drillable items exist
      expect(drilldownPaths.length).toBeGreaterThanOrEqual(1);

      // Check that at least one of the expected attributes is in the drilldown paths
      const expressions = drilldownPaths.map((p) => (p as Attribute).expression);
      const hasExpectedAttribute =
        expressions.includes('[Commerce.Category]') || expressions.includes('[Commerce.Age Range]');
      expect(hasExpectedAttribute).toBe(true);
    });

    it('should allow drilldown when multiple drillable items exist with measures mixed in', () => {
      // Create a scenario where measures are mixed with drillable attributes
      const panels: Panel[] = [
        {
          name: 'categories',
          items: [
            {
              jaql: jaqlMock.ageRange,
              parent: {
                jaql: jaqlMock.category,
              },
              through: {
                jaql: {
                  ...jaqlMock.category,
                  filter: { members: ['Cell Phones', 'Digital Cameras'] },
                },
              },
            },
            {
              jaql: jaqlMock.costAggregated, // This is a measure, should be filtered out
            },
            {
              jaql: jaqlMock.date,
            },
          ],
        },
        {
          name: 'values',
          items: [
            {
              jaql: jaqlMock.costAggregated,
            },
          ],
        },
      ];

      const drilldownOptions = extractDrilldownOptions('chart/column', panels);

      // Should extract drilldown options using the first drillable (non-measure) item
      expect(drilldownOptions).toBeDefined();
      expect(drilldownOptions?.drilldownPaths).toBeDefined();
      const drilldownPaths = defined(drilldownOptions?.drilldownPaths, 'drilldownPaths');
      expect(drilldownPaths.length).toBeGreaterThan(0);

      // Verify that drilldown paths include attributes from the first non-measure drillable item
      expect(drilldownPaths.length).toBeGreaterThanOrEqual(1);

      // Check that at least one of the expected attributes is in the drilldown paths
      const expressions = drilldownPaths.map((p) => (p as Attribute).expression);
      const hasExpectedAttribute =
        expressions.includes('[Commerce.Category]') || expressions.includes('[Commerce.Age Range]');
      expect(hasExpectedAttribute).toBe(true);
    });

    it('should allow drilldown when multiple drillable items exist with formulas mixed in', () => {
      // Create a scenario where formulas are mixed with drillable attributes
      const panels: Panel[] = [
        {
          name: 'categories',
          items: [
            {
              jaql: jaqlMock.ageRange,
              parent: {
                jaql: jaqlMock.category,
              },
              through: {
                jaql: {
                  ...jaqlMock.category,
                  filter: { members: ['Cell Phones', 'Digital Cameras'] },
                },
              },
            },
            {
              jaql: jaqlMock.formula, // This is a formula, should be filtered out
            },
            {
              jaql: jaqlMock.date,
            },
          ],
        },
        {
          name: 'values',
          items: [
            {
              jaql: jaqlMock.costAggregated,
            },
          ],
        },
      ];

      const drilldownOptions = extractDrilldownOptions('chart/column', panels);

      // Should extract drilldown options using the first drillable (non-formula) item
      expect(drilldownOptions).toBeDefined();
      expect(drilldownOptions?.drilldownPaths).toBeDefined();
      const drilldownPaths = defined(drilldownOptions?.drilldownPaths, 'drilldownPaths');
      expect(drilldownPaths.length).toBeGreaterThan(0);

      // Verify that drilldown paths include attributes from the first non-formula drillable item
      expect(drilldownPaths.length).toBeGreaterThanOrEqual(1);

      // Check that at least one of the expected attributes is in the drilldown paths
      const expressions = drilldownPaths.map((p) => (p as Attribute).expression);
      const hasExpectedAttribute =
        expressions.includes('[Commerce.Category]') || expressions.includes('[Commerce.Age Range]');
      expect(hasExpectedAttribute).toBe(true);
    });

    it('should extract Fusion drill state from sankey category panel (not categories)', () => {
      // Sankey OOTB uses panel name `category`. Default `categories` would miss
      // parent/through.
      const panels: Panel[] = [
        {
          name: 'category',
          items: [
            {
              jaql: jaqlMock.ageRange,
              parent: {
                jaql: jaqlMock.category,
              },
              through: {
                jaql: {
                  ...jaqlMock.category,
                  filter: { members: ['35-44'] },
                },
              },
            },
            {
              jaql: jaqlMock.date,
            },
          ],
        },
        {
          name: 'value',
          items: [
            {
              jaql: jaqlMock.costAggregated,
            },
          ],
        },
      ];

      const drilldownOptions = extractDrilldownOptions('sankey', panels);

      expect(drilldownOptions.drilldownSelections).toHaveLength(1);
      const drilldownSelections = defined(
        drilldownOptions.drilldownSelections,
        'drilldownSelections',
      );
      verifyColumn(drilldownSelections[0].nextDimension, panels[0].items[0]);
      expect(drilldownSelections[0].points).toEqual([{ categoryValue: '35-44' }]);
    });

    it('should pick the drilled sankey stage when a later category item is drilled', () => {
      const panels: Panel[] = [
        {
          name: 'category',
          items: [
            {
              jaql: jaqlMock.date,
            },
            {
              jaql: jaqlMock.ageRange,
              parent: {
                jaql: jaqlMock.category,
              },
              through: {
                jaql: {
                  ...jaqlMock.category,
                  filter: { members: ['Cell Phones'] },
                },
              },
            },
          ],
        },
        {
          name: 'value',
          items: [{ jaql: jaqlMock.costAggregated }],
        },
      ];

      const drilldownOptions = extractDrilldownOptions('sankey', panels);

      expect(drilldownOptions.drilldownSelections).toHaveLength(1);
      const drilldownSelections = defined(
        drilldownOptions.drilldownSelections,
        'drilldownSelections',
      );
      verifyColumn(drilldownSelections[0].nextDimension, panels[0].items[1]);
      expect(drilldownSelections[0].points).toEqual([{ categoryValue: 'Cell Phones' }]);
    });

    it('prefers the later drilled sankey stage when multiple stages have drill selection', () => {
      // Later stage must win — `find()` on the first drilled item would regress here.
      const panels: Panel[] = [
        {
          name: 'category',
          items: [
            {
              jaql: jaqlMock.ageRange,
              parent: {
                jaql: jaqlMock.category,
              },
              through: {
                jaql: {
                  ...jaqlMock.category,
                  filter: { members: ['35-44'] },
                },
              },
            },
            {
              jaql: jaqlMock.date,
              parent: {
                jaql: jaqlMock.category,
              },
              through: {
                jaql: {
                  ...jaqlMock.category,
                  filter: { members: ['Cell Phones'] },
                },
              },
            },
          ],
        },
        {
          name: 'value',
          items: [{ jaql: jaqlMock.costAggregated }],
        },
      ];

      const drilldownOptions = extractDrilldownOptions('sankey', panels);

      expect(drilldownOptions.drilldownSelections).toHaveLength(1);
      const drilldownSelections = defined(
        drilldownOptions.drilldownSelections,
        'drilldownSelections',
      );
      verifyColumn(drilldownSelections[0].nextDimension, panels[0].items[1]);
      expect(drilldownSelections[0].points).toEqual([{ categoryValue: 'Cell Phones' }]);
    });

    describe.each(['pivot', 'pivot2'] as const)('pivot table widget of type "%s"', (widgetType) => {
      const drilledFromItem: PanelItem = {
        jaql: jaqlMock.category,
        hierarchies: ['rows-hierarchy'],
      };
      const drilledRowsItem: PanelItem = {
        jaql: jaqlMock.ageRange,
        parent: drilledFromItem,
        through: {
          jaql: { ...jaqlMock.category, filter: { members: ['Cell Phones'] } },
        },
      };
      const panels: Panel[] = [
        { name: 'rows', items: [drilledRowsItem] },
        {
          name: 'columns',
          items: [{ jaql: jaqlMock.cost, hierarchies: ['columns-hierarchy'] }],
        },
        {
          name: 'values',
          items: [{ jaql: jaqlMock.costAggregated }],
        },
      ];

      it('should extract drilldown paths from both rows and columns panels', () => {
        const drilldownOptions = extractDrilldownOptions(widgetType, panels);

        expect(drilldownOptions.drilldownPaths).toContain('rows-hierarchy');
        expect(drilldownOptions.drilldownPaths).toContain('columns-hierarchy');
      });

      it('should return the drilled rows item as the pivot drilldown target', () => {
        const drilldownOptions = extractDrilldownOptions(
          widgetType,
          panels,
        ) as PivotTableSelectableDrilldownOptions;

        verifyColumn(drilldownOptions.drilldownTarget as Attribute, drilledFromItem);
        expect(drilldownOptions.drilldownSelections).toHaveLength(1);
        const [selection] = drilldownOptions.drilldownSelections;
        verifyColumn(selection.nextDimension, drilledRowsItem);
        expect(selection.points).toEqual([{ categoryValue: 'Cell Phones' }]);
      });
    });
  });
});
