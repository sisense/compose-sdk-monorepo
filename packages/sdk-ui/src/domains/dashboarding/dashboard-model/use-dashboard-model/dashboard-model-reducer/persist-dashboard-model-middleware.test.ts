import type { Filter } from '@sisense/sdk-data';
import { filterFactory, measureFactory } from '@sisense/sdk-data';
import cloneDeep from 'lodash-es/cloneDeep';

import { defined } from '@/__test-helpers__/defined';
import * as DM from '@/__test-helpers__/sample-ecommerce';
import { dashboardModelTranslator } from '@/domains/dashboarding/dashboard-model';
import type { SpecificWidgetOptions } from '@/domains/dashboarding/dashboard-model/types.js';
import type { WidgetsPanelColumnLayout } from '@/domains/dashboarding/types.js';
import { narrativeWidgetDto } from '@/domains/widgets/components/widget-by-id/__mocks__/narrative-widget-dto.js';
import type {
  PanelItem,
  TableWidgetStyle,
  WidgetDto,
} from '@/domains/widgets/components/widget-by-id/types';
import { WidgetDefinitionRegistry } from '@/domains/widgets/widget-definitions';
import { BUILT_IN_WIDGET_DEFINITIONS } from '@/domains/widgets/widget-definitions/built-in-definitions';
import type { DataPanelInput, JsonSchema } from '@/domains/widgets/widget-metadata/types';
import { widgetModelTranslator } from '@/domains/widgets/widget-model';
import type { WidgetModel } from '@/domains/widgets/widget-model';
import type { RestApi } from '@/infra/api/rest-api';
import type { AppSettings } from '@/infra/app/settings/settings';
import { getDefaultThemeSettings } from '@/infra/contexts/theme-provider/default-theme-settings';
import {
  createTestWidgetRegistry,
  customWidgetOf,
  customWidgetProps,
  DEFAULT_PLUGIN,
  STATIC_PLUGIN,
  TABBER,
} from '@/infra/plugins/__test-helpers__/widget-abilities-registry';
import { toWidgetDefinition } from '@/infra/plugins/widget-plugins/to-widget-definition';
import { toDashboardCode } from '@/modules/analytics-composer/dashboard/dashboard-composer.js';
import { translateWidgetsOptionsToJSON } from '@/modules/analytics-composer/nlq-v3-translator/shared/utils/translate-widgets-options.js';
import type { GenericDataOptions } from '@/types.js';

import { sampleEcommerceDashboard } from '../../__mocks__/sample-ecommerce-dashboard.js';
import { samplePivotDashboard } from '../../__mocks__/sample-pivot-dashboard.js';
import { createWidgetModel, dashboardOid } from '../../__test-helpers__/create-dashboard-model.js';
import {
  jumpToDashboardConfigFromWidgetDto,
  translateWidgetsOptions,
} from '../../translate-dashboard-utils.js';
import { persistDashboardModelMiddleware } from './persist-dashboard-model-middleware.js';
import { UseDashboardModelActionType, UseDashboardModelActionTypeInternal } from './types.js';

/** A registry with no plugin or legacy widgets: built-in widget types only. */
const builtInsOnly = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);

/** The sample e-commerce dashboard's widgets, failing the test when they are missing. */
const ecommerceWidgets = (): WidgetDto[] =>
  defined(sampleEcommerceDashboard.widgets, 'sample ecommerce widgets');

describe('persistDashboardModelMiddleware', () => {
  const testThemeSettings = getDefaultThemeSettings();
  const testAppSettings = {
    serverFeatures: {
      widgetDesignStyle: {
        key: 'widgetDesignStyle',
        active: false,
      },
    },
  } as AppSettings;

  it('should throw when dashboardOid is undefined', async () => {
    const restApi = {
      patchDashboard: vi.fn(),
      addWidgetToDashboard: vi.fn(),
      deleteWidgetFromDashboard: vi.fn(),
    };

    await expect(
      persistDashboardModelMiddleware({
        dashboardOid: undefined,
        action: { type: UseDashboardModelActionType.FILTERS_UPDATE, payload: [] },
        restApi: restApi as never,
        sharedMode: false,
        appSettings: testAppSettings,
        themeSettings: testThemeSettings,
        widgetRegistry: builtInsOnly,
      }),
    ).rejects.toThrow('Dashboard model is not initialized');
  });

  it('should patch dashboard for FILTERS_UPDATE', async () => {
    const restApi = {
      patchDashboard: vi.fn().mockResolvedValue(undefined),
      addWidgetToDashboard: vi.fn(),
      deleteWidgetFromDashboard: vi.fn(),
    };
    const filters = [filterFactory.members(DM.Commerce.Date, ['01/01/2021'])];

    const result = await persistDashboardModelMiddleware({
      dashboardOid,
      action: { type: UseDashboardModelActionType.FILTERS_UPDATE, payload: filters },
      restApi: restApi as never,
      sharedMode: false,
      appSettings: testAppSettings,
      themeSettings: testThemeSettings,
      widgetRegistry: builtInsOnly,
    });

    expect(restApi.patchDashboard).toHaveBeenCalledWith(
      dashboardOid,
      expect.objectContaining({ filters: expect.any(Array) }),
      false,
    );
    expect(result).toEqual({ type: UseDashboardModelActionType.FILTERS_UPDATE, payload: filters });
  });

  it('should include partialDtoOptions in the WidgetDto sent to the server on ADD_WIDGET', async () => {
    const serverWidget = {
      ...ecommerceWidgets()[0],
      oid: 'server-assigned-oid',
    };
    const restApi = {
      patchDashboard: vi.fn(),
      addWidgetToDashboard: vi.fn().mockResolvedValue(serverWidget),
      deleteWidgetFromDashboard: vi.fn(),
    };
    const newWidget = widgetModelTranslator.fromWidgetDto(ecommerceWidgets()[0]);

    await persistDashboardModelMiddleware({
      dashboardOid,
      action: {
        type: UseDashboardModelActionType.ADD_WIDGET,
        payload: {
          widget: newWidget,
          widgetOptions: {
            partialDtoOptions: {
              options: {
                dashboardFiltersMode: 'filter',
                selector: false,
                disableExportToCSV: true,
                hideFromWidgetList: true,
              },
            },
          },
        },
      },
      restApi: restApi as never,
      sharedMode: false,
      appSettings: testAppSettings,
      themeSettings: testThemeSettings,
      widgetRegistry: builtInsOnly,
    });

    const sentWidgetDto = restApi.addWidgetToDashboard.mock.calls[0][1];
    expect(sentWidgetDto.options?.disableExportToCSV).toBe(true);
    expect(sentWidgetDto.options?.hideFromWidgetList).toBe(true);
  });

  it('overlays the saved panels snapshot on the WidgetDto sent to the server on ADD_WIDGET', async () => {
    const barWidget = sampleEcommerceDashboard.widgets?.find(
      (w) => w.oid === '6560ce3b6f1df500326a06a5',
    );
    if (!barWidget) throw new Error('No bar widget in the sample dashboard');
    const source = cloneDeep(barWidget);
    source.metadata.panels = source.metadata.panels.map((panel) =>
      panel.name === 'values'
        ? {
            ...panel,
            items: [
              { ...panel.items[0], instanceid: 'SAVED-ID' },
              { ...panel.items[0], instanceid: 'SAVED-OFF', disabled: true },
            ],
          }
        : panel,
    );
    const restApi = {
      patchDashboard: vi.fn(),
      addWidgetToDashboard: vi
        .fn()
        .mockImplementation((_oid: string, dto: WidgetDto) =>
          Promise.resolve({ ...dto, oid: 'server-assigned-oid' }),
        ),
      deleteWidgetFromDashboard: vi.fn(),
    };

    const result = await persistDashboardModelMiddleware({
      dashboardOid,
      action: {
        type: UseDashboardModelActionType.ADD_WIDGET,
        payload: {
          widget: widgetModelTranslator.fromWidgetDto(cloneDeep(source)),
          widgetOptions: translateWidgetsOptions([source])[source.oid],
        },
      },
      restApi: restApi as never,
      sharedMode: false,
      appSettings: testAppSettings,
      themeSettings: testThemeSettings,
      widgetRegistry: builtInsOnly,
    });

    const sentWidgetDto: WidgetDto = restApi.addWidgetToDashboard.mock.calls[0][1];
    const sentValues = sentWidgetDto.metadata.panels.find((p) => p.name === 'values');
    expect(sentValues?.items.map((item) => [item.instanceid, item.disabled])).toEqual([
      ['SAVED-ID', undefined],
      ['SAVED-OFF', true],
    ]);
    // The written DTO comes back, so a host need not rebuild it without the saved panels.
    expect(result?.type === UseDashboardModelActionType.ADD_WIDGET && result.payload).toMatchObject(
      {
        widgetDto: { ...sentWidgetDto, oid: 'server-assigned-oid' },
      },
    );
  });

  it('projects the dashboard-level tabber config onto the WidgetDto sent to the server on ADD_WIDGET', async () => {
    const baseWidget = ecommerceWidgets()[0];
    const tabberDto = {
      ...baseWidget,
      oid: 'tabber-1',
      type: 'WidgetsTabber',
      subtype: 'WidgetsTabber',
      metadata: { panels: [] },
      style: {
        activeTab: '0',
        showTitle: false,
        showSeparators: true,
        useSelectedBkg: false,
        useUnselectedBkg: false,
        tabsSize: 'MEDIUM',
        tabsInterval: 'MEDIUM',
        tabsAlignment: 'CENTER',
        selectedColor: '#000000',
        selectedBkgColor: '#ffffff',
        unselectedColor: '#666666',
        unselectedBkgColor: '#ffffff',
        descriptionColor: '#666666',
        tabCornerRadius: 'NONE',
        showDescription: false,
        tabs: [
          { title: 'TAB 1', displayWidgetIds: ['orig-a'], hideWidgetIds: [] },
          { title: 'TAB 2', displayWidgetIds: ['orig-b'], hideWidgetIds: [] },
        ],
      },
    } as unknown as WidgetDto;

    const restApi = {
      patchDashboard: vi.fn(),
      addWidgetToDashboard: vi.fn().mockResolvedValue({ ...tabberDto, oid: 'server-assigned-oid' }),
      deleteWidgetFromDashboard: vi.fn(),
    };
    const newWidget = widgetModelTranslator.fromWidgetDto(tabberDto);

    await persistDashboardModelMiddleware({
      dashboardOid,
      action: {
        type: UseDashboardModelActionType.ADD_WIDGET,
        payload: {
          widget: newWidget,
          // dashboard-level show/hide mapping carried from the source tabber on duplicate
          tabberConfig: {
            tabs: [{ displayWidgetIds: ['orig-a'] }, { displayWidgetIds: ['orig-b'] }],
          },
        },
      },
      restApi: restApi as never,
      sharedMode: false,
      appSettings: testAppSettings,
      themeSettings: testThemeSettings,
      widgetRegistry: builtInsOnly,
    });

    const sentWidgetDto = restApi.addWidgetToDashboard.mock.calls[0][1];
    // type/subtype restored by the widget-level translator (fixes the original crash)
    expect(sentWidgetDto.type).toBe('WidgetsTabber');
    expect(sentWidgetDto.subtype).toBe('WidgetsTabber');
    // tab names round-trip via the widget model...
    expect(sentWidgetDto.style.tabs.map((t: { title: string }) => t.title)).toEqual([
      'TAB 1',
      'TAB 2',
    ]);
    // ...and the dashboard-level show/hide mapping is projected back onto the DTO.
    expect(
      sentWidgetDto.style.tabs.map((t: { displayWidgetIds: string[] }) => t.displayWidgetIds),
    ).toEqual([['orig-a'], ['orig-b']]);
  });

  it('persists pivot (Map) JTD on ADD_WIDGET, end-to-end through toWidgetDto-rebuilt panels', async () => {
    // Real pivot widget (rows: Brand, values: Cost, columns: Gender) with instanceids.
    const pivotWidget = defined(samplePivotDashboard.widgets, 'sample pivot widgets')[0];
    const rowsInstanceId = defined(
      defined(
        pivotWidget.metadata.panels.find((p) => p.name === 'rows'),
        'rows panel',
      ).items[0].instanceid,
      'rows instanceid',
    );

    // Attach a per-dimension (pivot) JTD target referencing the rows dimension.
    const pivotWidgetWithJtd = {
      ...pivotWidget,
      drillToDashboardConfig: {
        drillToDashboardRightMenuCaption: 'Jump to ',
        drillToDashboardNavigateType: 2,
        drillToDashboardNavigateTypePivot: 2,
        displayToolbarRow: true,
        displayFilterPane: true,
        modalWindowMeasurement: '%',
        dashboardIds: [
          {
            oid: 'target-dash-oid',
            id: 'target-dash-oid',
            caption: 'Drill target',
            pivotDimensions: [rowsInstanceId],
          },
        ],
        enabled: true,
        version: '1',
      },
    } as unknown as WidgetDto;

    // READ the pivot JTD into a Map-based config (as fromDashboardDto/widgetsOptions would).
    const jtdConfig = jumpToDashboardConfigFromWidgetDto(pivotWidgetWithJtd);
    expect(jtdConfig && 'targets' in jtdConfig && jtdConfig.targets instanceof Map).toBe(true);

    const newWidget = widgetModelTranslator.fromWidgetDto(pivotWidgetWithJtd);
    const restApi = {
      patchDashboard: vi.fn(),
      addWidgetToDashboard: vi
        .fn()
        .mockResolvedValue({ ...pivotWidgetWithJtd, oid: 'server-assigned-oid' }),
      deleteWidgetFromDashboard: vi.fn(),
    };

    await persistDashboardModelMiddleware({
      dashboardOid,
      action: {
        type: UseDashboardModelActionType.ADD_WIDGET,
        payload: { widget: newWidget, widgetOptions: { jtdConfig } },
      },
      restApi: restApi as never,
      sharedMode: false,
      appSettings: testAppSettings,
      themeSettings: testThemeSettings,
      widgetRegistry: builtInsOnly,
    });

    const sentWidgetDto = restApi.addWidgetToDashboard.mock.calls[0][1];
    // The duplicate previously dropped drillToDashboardConfig entirely; now it is restored.
    expect(sentWidgetDto.drillToDashboardConfig?.version).toBe('1');
    const dashboardIds = defined(
      sentWidgetDto.drillToDashboardConfig,
      'drillToDashboardConfig',
    ).dashboardIds;
    expect(dashboardIds).toHaveLength(1);
    expect(dashboardIds[0].caption).toBe('Drill target');
    const pivotDimensions = dashboardIds[0].pivotDimensions as string[];
    expect(pivotDimensions).toHaveLength(1);
    // The referenced instanceid resolves to a panel item in the produced DTO.
    const allItems = sentWidgetDto.metadata.panels.flatMap((p: { items: unknown[] }) => p.items);
    expect(
      allItems.some((it: { instanceid?: string }) => it.instanceid === pivotDimensions[0]),
    ).toBe(true);
  });

  it('overlays its own panels when a copy of a pivot with JTD is copied again', async () => {
    const pivotSource = samplePivotDashboard.widgets?.[0];
    if (!pivotSource) throw new Error('No pivot widget in the sample pivot dashboard');
    const rows = pivotSource.metadata.panels.find((p) => p.name === 'rows');
    const rowsInstanceId = rows?.items[0]?.instanceid;
    if (!rows || !rowsInstanceId) throw new Error('No rows item with an instanceid');
    const original: WidgetDto = {
      ...cloneDeep(pivotSource),
      metadata: {
        ...pivotSource.metadata,
        panels: pivotSource.metadata.panels.map((panel) =>
          panel.name === 'rows'
            ? {
                ...panel,
                items: [
                  ...panel.items,
                  { ...panel.items[0], instanceid: 'DISABLED-ROW', disabled: true },
                ],
              }
            : panel,
        ),
      },
      drillToDashboardConfig: {
        drillToDashboardRightMenuCaption: 'Jump to ',
        drillToDashboardNavigateType: 2,
        drillToDashboardNavigateTypePivot: 2,
        displayToolbarRow: true,
        displayFilterPane: true,
        modalWindowMeasurement: '%',
        dashboardIds: [
          {
            oid: 'target-dash-oid',
            id: 'target-dash-oid',
            caption: 'Drill target',
            pivotDimensions: [rowsInstanceId],
          },
        ],
        enabled: true,
        version: '1',
      } as unknown as WidgetDto['drillToDashboardConfig'],
    };
    let serverOid = 0;
    const restApi = {
      patchDashboard: vi.fn(),
      addWidgetToDashboard: vi.fn().mockImplementation((_oid: string, dto: WidgetDto) => {
        serverOid += 1;
        return Promise.resolve({ ...dto, oid: `copy-${serverOid}` });
      }),
      deleteWidgetFromDashboard: vi.fn(),
    };
    const addWidget = async (widget: WidgetModel, widgetOptions: SpecificWidgetOptions) => {
      const result = await persistDashboardModelMiddleware({
        dashboardOid,
        action: {
          type: UseDashboardModelActionType.ADD_WIDGET,
          payload: { widget, widgetOptions },
        },
        restApi: restApi as never,
        sharedMode: false,
        appSettings: testAppSettings,
        themeSettings: testThemeSettings,
        widgetRegistry: builtInsOnly,
      });
      if (
        result?.type !== UseDashboardModelActionType.ADD_WIDGET ||
        !('widget' in result.payload)
      ) {
        throw new Error('ADD_WIDGET did not return a widget');
      }
      return result.payload;
    };

    const firstCopy = await addWidget(
      widgetModelTranslator.fromWidgetDto(cloneDeep(original)),
      translateWidgetsOptions([original])[original.oid],
    );
    expect(firstCopy.widgetOptions?.partialDtoOptions?.type).toBe(original.type);
    await addWidget(firstCopy.widget, firstCopy.widgetOptions ?? {});

    const [firstSent, secondSent] = restApi.addWidgetToDashboard.mock.calls.map(
      ([, dto]) => dto as WidgetDto,
    );
    // The copy's snapshot is the DTO as written, not the original's.
    expect(firstCopy.widgetOptions?.partialDtoOptions?.panels).toEqual(
      firstSent.metadata.panels.filter((panel) => panel.name !== 'filters'),
    );
    expect(secondSent.metadata.panels).toEqual(firstSent.metadata.panels);
    const secondRows = secondSent.metadata.panels.find((p) => p.name === 'rows');
    expect(secondRows?.items.map((item) => item.instanceid)).toEqual([
      rowsInstanceId,
      'DISABLED-ROW',
    ]);
    expect(
      (secondSent.drillToDashboardConfig?.dashboardIds[0] as { pivotDimensions?: string[] })
        .pivotDimensions,
    ).toEqual([rowsInstanceId]);
  });

  it('keeps the snapshot of a widget added without options out of generated code and JSON', async () => {
    const source = sampleEcommerceDashboard.widgets?.[0];
    if (!source) throw new Error('No widget in the sample dashboard');
    const restApi = {
      patchDashboard: vi.fn(),
      addWidgetToDashboard: vi
        .fn()
        .mockImplementation((_oid: string, dto: WidgetDto) =>
          Promise.resolve({ ...dto, oid: 'added-oid' }),
        ),
      deleteWidgetFromDashboard: vi.fn(),
    };

    const result = await persistDashboardModelMiddleware({
      dashboardOid,
      action: {
        type: UseDashboardModelActionType.ADD_WIDGET,
        payload: { widget: widgetModelTranslator.fromWidgetDto(cloneDeep(source)) },
      },
      restApi: restApi as never,
      sharedMode: false,
      appSettings: testAppSettings,
      themeSettings: testThemeSettings,
      widgetRegistry: builtInsOnly,
    });
    if (result?.type !== UseDashboardModelActionType.ADD_WIDGET || !('widget' in result.payload)) {
      throw new Error('ADD_WIDGET did not return a widget');
    }
    const addedOptions = result.payload.widgetOptions;
    // The model keeps the snapshot, so a copy of this widget overlays its panels.
    expect(addedOptions?.partialDtoOptions?.panels).toBeDefined();

    const dashboardProps = dashboardModelTranslator.toDashboardProps(
      dashboardModelTranslator.fromDashboardDto(sampleEcommerceDashboard),
    );
    const widgetsOptions = { ...dashboardProps.widgetsOptions, 'added-oid': addedOptions ?? {} };

    expect(translateWidgetsOptionsToJSON({ 'added-oid': addedOptions ?? {} })).toBeUndefined();
    expect(translateWidgetsOptionsToJSON(widgetsOptions)).toEqual(
      translateWidgetsOptionsToJSON(dashboardProps.widgetsOptions ?? {}),
    );
    expect(toDashboardCode({ dashboardProps: { ...dashboardProps, widgetsOptions } })).toBe(
      toDashboardCode({ dashboardProps }),
    );
  });

  it('should add widget and return transformed payload for ADD_WIDGET', async () => {
    const serverWidget = {
      ...ecommerceWidgets()[0],
      oid: 'server-assigned-oid',
    };
    const restApi = {
      patchDashboard: vi.fn(),
      addWidgetToDashboard: vi.fn().mockResolvedValue(serverWidget),
      deleteWidgetFromDashboard: vi.fn(),
    };
    const newWidget = widgetModelTranslator.fromWidgetDto(ecommerceWidgets()[0]);

    const result = await persistDashboardModelMiddleware({
      dashboardOid,
      action: { type: UseDashboardModelActionType.ADD_WIDGET, payload: newWidget },
      restApi: restApi as never,
      sharedMode: false,
      appSettings: testAppSettings,
      themeSettings: testThemeSettings,
      widgetRegistry: builtInsOnly,
    });

    expect(restApi.addWidgetToDashboard).toHaveBeenCalledWith(
      dashboardOid,
      expect.any(Object),
      false,
    );
    expect(result).toEqual({
      type: UseDashboardModelActionType.ADD_WIDGET,
      payload: expect.objectContaining({
        widget: expect.objectContaining({ oid: 'server-assigned-oid' }),
        // The new widget's options hold the snapshot of the DTO as written.
        widgetOptions: {
          partialDtoOptions: {
            panels: expect.any(Array),
            type: expect.any(String),
          },
        },
      }),
    });
  });

  it('falls back to the dashboard data source for a narrative widget on ADD_WIDGET, like a text widget', async () => {
    const restApi = {
      patchDashboard: vi.fn(),
      addWidgetToDashboard: vi.fn().mockResolvedValue(narrativeWidgetDto),
      deleteWidgetFromDashboard: vi.fn(),
    };
    // A code-composed narrative widget carries no data source of its own.
    const newWidget = widgetModelTranslator.fromNarrativeWidgetProps({
      title: 'Dashboard Narrative',
    });

    await persistDashboardModelMiddleware({
      dashboardOid,
      action: { type: UseDashboardModelActionType.ADD_WIDGET, payload: newWidget },
      restApi: restApi as never,
      sharedMode: false,
      appSettings: testAppSettings,
      themeSettings: testThemeSettings,
      widgetRegistry: builtInsOnly,
      dashboardDataSource: {
        title: 'Sample ECommerce',
        type: 'elasticube',
        id: 'localhost_aSampleIAAaECommerce',
        address: 'LocalHost',
      },
    });

    const sentDto = restApi.addWidgetToDashboard.mock.calls[0][1] as WidgetDto;
    expect(sentDto.type).toBe('dashboardnarrative');
    expect(sentDto.datasource).toMatchObject({
      title: 'Sample ECommerce',
      id: 'localhost_aSampleIAAaECommerce',
      address: 'LocalHost',
    });
  });

  it('persists a filter widget on ADD_WIDGET, falling back to the dashboard data source when it has none', async () => {
    const restApi = {
      patchDashboard: vi.fn(),
      // Echo the sent DTO back with a server oid, like the add-widget endpoint does.
      addWidgetToDashboard: vi
        .fn()
        .mockImplementation((_oid: string, dto: WidgetDto) =>
          Promise.resolve({ ...dto, oid: 'server-filter-oid' }),
        ),
      deleteWidgetFromDashboard: vi.fn(),
    };
    // A code-composed FilterWidget may omit its data source (it queries the default one).
    const newWidget = widgetModelTranslator.fromWidgetProps({
      id: 'temp-filter',
      widgetType: 'filter',
      attribute: DM.Commerce.AgeRange,
      filterType: 'members',
      isMultiselect: false,
    });

    const result = await persistDashboardModelMiddleware({
      dashboardOid,
      action: { type: UseDashboardModelActionType.ADD_WIDGET, payload: newWidget },
      restApi: restApi as never,
      sharedMode: false,
      appSettings: testAppSettings,
      themeSettings: testThemeSettings,
      widgetRegistry: builtInsOnly,
      dashboardDataSource: {
        title: 'Sample ECommerce',
        type: 'elasticube',
        id: 'localhost_aSampleIAAaECommerce',
        address: 'LocalHost',
      },
    });

    const sentDto = restApi.addWidgetToDashboard.mock.calls[0][1] as WidgetDto;
    expect(sentDto.type).toBe('filter');
    expect(sentDto.datasource).toMatchObject({
      title: 'Sample ECommerce',
      id: 'localhost_aSampleIAAaECommerce',
      address: 'LocalHost',
    });
    expect(sentDto.style).toMatchObject({ filterType: 'members', multiSelection: false });

    const persistedWidget = (result.payload as { widget: WidgetModel }).widget;
    expect(persistedWidget.oid).toBe('server-filter-oid');
    expect(persistedWidget.widgetType).toBe('filter');
    expect(persistedWidget.filterWidgetData?.attribute.expression).toBe('[Commerce.Age Range]');
  });

  it('should throw when addWidgetToDashboard returns null', async () => {
    const restApi = {
      patchDashboard: vi.fn(),
      addWidgetToDashboard: vi.fn().mockResolvedValue(null),
      deleteWidgetFromDashboard: vi.fn(),
    };
    const newWidget = widgetModelTranslator.fromWidgetDto(ecommerceWidgets()[0]);

    await expect(
      persistDashboardModelMiddleware({
        dashboardOid,
        action: { type: UseDashboardModelActionType.ADD_WIDGET, payload: newWidget },
        restApi: restApi as never,
        sharedMode: false,
        appSettings: testAppSettings,
        themeSettings: testThemeSettings,
        widgetRegistry: builtInsOnly,
      }),
    ).rejects.toThrow('Failed to add widget to dashboard');
  });

  it('should add widget with custom layout, patch layout with server OID, and return widget and fixed layout for ADD_WIDGET', async () => {
    const tempOid = 'temp-duplicate-123';
    const serverOid = 'server-assigned-oid';
    const serverWidgetDto = {
      ...ecommerceWidgets()[0],
      oid: serverOid,
    };
    const restApi = {
      patchDashboard: vi.fn().mockResolvedValue(undefined),
      addWidgetToDashboard: vi.fn().mockResolvedValue(serverWidgetDto),
      deleteWidgetFromDashboard: vi.fn(),
    };
    const inputWidget = createWidgetModel(tempOid);
    const customLayout: WidgetsPanelColumnLayout = {
      columns: [
        {
          widthPercentage: 100,
          rows: [
            {
              cells: [
                { widgetId: 'existing', widthPercentage: 50 },
                { widgetId: tempOid, widthPercentage: 50 },
              ],
            },
          ],
        },
      ],
    };

    const result = await persistDashboardModelMiddleware({
      dashboardOid,
      action: {
        type: UseDashboardModelActionType.ADD_WIDGET,
        payload: { widget: inputWidget, widgetsPanelLayout: customLayout },
      },
      restApi: restApi as never,
      sharedMode: false,
      appSettings: testAppSettings,
      themeSettings: testThemeSettings,
      widgetRegistry: builtInsOnly,
    });

    expect(restApi.addWidgetToDashboard).toHaveBeenCalledWith(
      dashboardOid,
      expect.any(Object),
      false,
    );
    expect(restApi.patchDashboard).toHaveBeenCalledWith(
      dashboardOid,
      expect.objectContaining({ layout: expect.any(Object) }),
      false,
    );
    const patchCall = restApi.patchDashboard.mock.calls[0];
    expect(JSON.stringify(patchCall[1])).toContain(serverOid);
    expect(result).toEqual({
      type: UseDashboardModelActionType.ADD_WIDGET,
      payload: {
        widget: expect.objectContaining({ oid: serverOid }),
        widgetsPanelLayout: expect.objectContaining({
          columns: expect.arrayContaining([
            expect.objectContaining({
              rows: expect.arrayContaining([
                expect.objectContaining({
                  cells: expect.arrayContaining([
                    expect.objectContaining({ widgetId: 'existing', widthPercentage: 50 }),
                    expect.objectContaining({ widgetId: serverOid, widthPercentage: 50 }),
                  ]),
                }),
              ]),
            }),
          ]),
        }),
        widgetDto: expect.objectContaining({ oid: serverOid }),
        widgetOptions: {
          partialDtoOptions: { panels: expect.any(Array), type: expect.any(String) },
        },
      },
    });
  });

  it('should patch dashboard for WIDGETS_PANEL_LAYOUT_UPDATE', async () => {
    const restApi = {
      patchDashboard: vi.fn().mockResolvedValue(undefined),
      addWidgetToDashboard: vi.fn(),
      deleteWidgetFromDashboard: vi.fn(),
    };
    const layout: WidgetsPanelColumnLayout = {
      columns: [
        {
          widthPercentage: 100,
          rows: [{ cells: [{ widgetId: 'w1', widthPercentage: 100 }] }],
        },
      ],
    };

    const result = await persistDashboardModelMiddleware({
      dashboardOid,
      action: { type: UseDashboardModelActionType.WIDGETS_PANEL_LAYOUT_UPDATE, payload: layout },
      restApi: restApi as never,
      sharedMode: false,
      appSettings: testAppSettings,
      themeSettings: testThemeSettings,
      widgetRegistry: builtInsOnly,
    });

    expect(restApi.patchDashboard).toHaveBeenCalledWith(
      dashboardOid,
      expect.objectContaining({ layout: expect.any(Object) }),
      false,
    );
    expect(result).toEqual({
      type: UseDashboardModelActionType.WIDGETS_PANEL_LAYOUT_UPDATE,
      payload: layout,
    });
  });

  it('should patch the dashboard settings for UPDATE_ON_EVERY_CHANGE_UPDATE, keeping the others', async () => {
    const restApi = { patchDashboard: vi.fn().mockResolvedValue(undefined) };
    const action = {
      type: UseDashboardModelActionType.UPDATE_ON_EVERY_CHANGE_UPDATE,
      payload: false,
    } as const;

    const result = await persistDashboardModelMiddleware({
      dashboardOid,
      action,
      restApi: restApi as never,
      sharedMode: true,
      appSettings: testAppSettings,
      themeSettings: testThemeSettings,
      widgetRegistry: builtInsOnly,
      model: { settings: { autoUpdateOnFiltersChange: true, useAcceleration: true } } as never,
    });

    expect(restApi.patchDashboard).toHaveBeenCalledWith(
      dashboardOid,
      { settings: { autoUpdateOnFiltersChange: false, useAcceleration: true } },
      true,
    );
    expect(result).toEqual(action);
  });

  it('should delete widgets for WIDGETS_DELETE', async () => {
    const restApi = {
      patchDashboard: vi.fn(),
      addWidgetToDashboard: vi.fn(),
      deleteWidgetFromDashboard: vi.fn().mockResolvedValue(undefined),
    };

    const result = await persistDashboardModelMiddleware({
      dashboardOid,
      action: { type: UseDashboardModelActionType.WIDGETS_DELETE, payload: ['w1', 'w2'] },
      restApi: restApi as never,
      sharedMode: false,
      appSettings: testAppSettings,
      themeSettings: testThemeSettings,
      widgetRegistry: builtInsOnly,
    });

    expect(restApi.deleteWidgetFromDashboard).toHaveBeenCalledTimes(2);
    expect(restApi.deleteWidgetFromDashboard).toHaveBeenCalledWith(dashboardOid, 'w1', false);
    expect(restApi.deleteWidgetFromDashboard).toHaveBeenCalledWith(dashboardOid, 'w2', false);
    expect(result).toEqual({
      type: UseDashboardModelActionType.WIDGETS_DELETE,
      payload: ['w1', 'w2'],
    });
  });

  it('should patch layout and delete widgets for UPDATE_WIDGETS_PANEL_LAYOUT_AND_WIDGETS_DELETE', async () => {
    const restApi = {
      patchDashboard: vi.fn().mockResolvedValue(undefined),
      addWidgetToDashboard: vi.fn(),
      deleteWidgetFromDashboard: vi.fn().mockResolvedValue(undefined),
    };
    const layout: WidgetsPanelColumnLayout = {
      columns: [
        {
          widthPercentage: 100,
          rows: [{ cells: [{ widgetId: 'remaining', widthPercentage: 100 }] }],
        },
      ],
    };

    const result = await persistDashboardModelMiddleware({
      dashboardOid,
      action: {
        type: UseDashboardModelActionTypeInternal.UPDATE_WIDGETS_PANEL_LAYOUT_AND_WIDGETS_DELETE,
        payload: { widgetsPanel: layout, widgets: ['w1', 'w2'] },
      },
      restApi: restApi as never,
      sharedMode: true,
      appSettings: testAppSettings,
      themeSettings: testThemeSettings,
      widgetRegistry: builtInsOnly,
    });

    expect(restApi.patchDashboard).toHaveBeenCalledWith(
      dashboardOid,
      expect.objectContaining({ layout: expect.any(Object) }),
      true,
    );
    expect(restApi.deleteWidgetFromDashboard).toHaveBeenCalledWith(dashboardOid, 'w1', true);
    expect(restApi.deleteWidgetFromDashboard).toHaveBeenCalledWith(dashboardOid, 'w2', true);
    expect(result).toEqual({
      type: UseDashboardModelActionTypeInternal.UPDATE_WIDGETS_PANEL_LAYOUT_AND_WIDGETS_DELETE,
      payload: { widgetsPanel: layout, widgets: ['w1', 'w2'] },
    });
  });

  describe('ADD_WIDGET writes the declared slots of a plugin widget', () => {
    const SLOTTED_PLUGIN = 'slotted-plugin';
    const SLOTS: DataPanelInput[] = [
      { name: 'category', type: 'dimension' },
      { name: 'breakBy', type: 'dimension' },
      { name: 'value', type: 'measure' },
    ];
    const revenue = { column: measureFactory.sum(DM.Commerce.Revenue) };
    const ageRange = { column: DM.Commerce.AgeRange };
    const { dataSource } = widgetModelTranslator.fromWidgetDto(
      (sampleEcommerceDashboard.widgets ?? [])[0],
    );

    /** A registry holding one plugin that declares the given data slots and settings. */
    const registryWithSlots = (
      inputs: DataPanelInput[],
      name = SLOTTED_PLUGIN,
      settings?: JsonSchema,
    ): WidgetDefinitionRegistry => {
      const registry = new WidgetDefinitionRegistry(BUILT_IN_WIDGET_DEFINITIONS);
      const definition = toWidgetDefinition(
        { ...customWidgetOf(name), dataPanel: { config: { inputs } } },
        `${name}-manifest`,
      );
      registry.register(
        // The plugin-facing declaration types only `inputs`; a registered definition carries the
        // whole data panel config (`DataPanelConfig`), the `settings` schema included.
        settings ? { ...definition, dataPanel: { config: { inputs, settings } } } : definition,
        'plugin',
      );
      return registry;
    };

    const echoingRestApi = () => ({
      patchDashboard: vi.fn(),
      addWidgetToDashboard: vi
        .fn()
        .mockImplementation((_oid: string, dto: WidgetDto) =>
          Promise.resolve({ ...dto, oid: 'server-assigned-oid' }),
        ),
      deleteWidgetFromDashboard: vi.fn(),
    });

    /** Adds a custom widget through the middleware and returns the posted DTO and the action. */
    const addCustomWidget = async (params: {
      registry: WidgetDefinitionRegistry;
      customWidgetType?: string;
      dataOptions?: GenericDataOptions;
      widgetOptions?: SpecificWidgetOptions;
    }) => {
      const restApi = echoingRestApi();
      const widget = widgetModelTranslator.fromWidgetProps(
        customWidgetProps(params.customWidgetType ?? SLOTTED_PLUGIN, {
          dataSource,
          dataOptions: params.dataOptions ?? {},
        }),
      );
      const result = await persistDashboardModelMiddleware({
        dashboardOid,
        action: {
          type: UseDashboardModelActionType.ADD_WIDGET,
          payload: { widget, widgetOptions: params.widgetOptions },
        },
        restApi: restApi as never,
        sharedMode: false,
        appSettings: testAppSettings,
        themeSettings: testThemeSettings,
        widgetRegistry: params.registry,
      });
      return {
        result,
        sentDto: restApi.addWidgetToDashboard.mock.calls[0][1] as WidgetDto,
      };
    };

    const panelsOf = (dto: WidgetDto) =>
      dto.metadata.panels.map((panel) => [panel.name, panel.items.length]);

    it('posts every declared slot, in declared order, empty when the caller gave it no items', async () => {
      const { sentDto } = await addCustomWidget({
        registry: registryWithSlots(SLOTS),
        dataOptions: { value: [revenue] },
      });

      expect(panelsOf(sentDto)).toEqual([
        ['category', 0],
        ['breakBy', 0],
        ['value', 1],
        ['filters', 0],
      ]);
    });

    it('posts the declared order, not the caller order', async () => {
      const { sentDto } = await addCustomWidget({
        registry: registryWithSlots(SLOTS),
        dataOptions: { value: [revenue], category: [ageRange] },
      });

      expect(panelsOf(sentDto)).toEqual([
        ['category', 1],
        ['breakBy', 0],
        ['value', 1],
        ['filters', 0],
      ]);
    });

    it('posts an undeclared data options key after the declared slots', async () => {
      const { sentDto } = await addCustomWidget({
        registry: registryWithSlots(SLOTS),
        dataOptions: { extra: [ageRange], value: [revenue] },
      });

      expect(panelsOf(sentDto)).toEqual([
        ['category', 0],
        ['breakBy', 0],
        ['value', 1],
        ['extra', 1],
        ['filters', 0],
      ]);
    });

    it('posts a declared slot name that is no data options key under its declared name', async () => {
      const { sentDto } = await addCustomWidget({
        registry: registryWithSlots([{ name: 'break by', type: 'dimension' }]),
        dataOptions: {},
      });

      expect(panelsOf(sentDto)).toEqual([
        ['break by', 0],
        ['filters', 0],
      ]);
    });

    it('posts one panel for a slot whose literal name the caller used as the data options key', async () => {
      const { sentDto } = await addCustomWidget({
        registry: registryWithSlots([{ name: 'break by', type: 'dimension' }]),
        dataOptions: { 'break by': [ageRange] },
      });

      expect(panelsOf(sentDto)).toEqual([
        ['break by', 1],
        ['filters', 0],
      ]);
    });

    it('posts a slot of cardinality single in declared order, like a loaded widget', async () => {
      const { sentDto } = await addCustomWidget({
        registry: registryWithSlots([
          { name: 'value', type: 'measure', cardinality: 'single' },
          { name: 'category', type: 'dimension' },
        ]),
        dataOptions: { category: [ageRange] },
      });

      expect(panelsOf(sentDto)).toEqual([
        ['value', 0],
        ['category', 1],
        ['filters', 0],
      ]);
    });

    it('returns the posted panels as the new widget saved panels snapshot', async () => {
      const { result, sentDto } = await addCustomWidget({
        registry: registryWithSlots(SLOTS),
        dataOptions: { value: [revenue] },
      });

      const payload = result?.type === UseDashboardModelActionType.ADD_WIDGET && result.payload;
      expect(
        payload && 'widgetOptions' in payload && payload.widgetOptions?.partialDtoOptions?.panels,
      ).toEqual(sentDto.metadata.panels.filter((panel) => panel.name !== 'filters'));
    });

    it('keeps the saved panels of a widget that already carries a snapshot (the duplicate path)', async () => {
      // A disabled item the model does not hold: it survives only through the snapshot, so the
      // assertion fails both when the declared slots are completed and when the snapshot is lost.
      const savedDisabledItem: PanelItem = {
        jaql: {
          dim: '[Commerce.Cost]',
          table: 'Commerce',
          column: 'Cost',
          datatype: 'numeric',
          title: 'Cost',
        },
        disabled: true,
        instanceid: 'saved-disabled-item',
      };
      const { sentDto } = await addCustomWidget({
        registry: registryWithSlots(SLOTS),
        dataOptions: { value: [revenue] },
        widgetOptions: {
          partialDtoOptions: {
            panels: [{ name: 'value', items: [savedDisabledItem] }],
            type: SLOTTED_PLUGIN,
          },
        },
      });

      expect(panelsOf(sentDto)).toEqual([
        ['value', 2],
        ['filters', 0],
      ]);
      expect(sentDto.metadata.panels[0].items[0]).toEqual(savedDisabledItem);
    });

    it('posts a registered plugin whose data panel declares no slot with the caller keys', async () => {
      // The mapping of a type that declares no slot still owns the keys of its `settings` schema,
      // so completing the declared slots would hoist `mode` ahead of the caller's `value`.
      const { sentDto } = await addCustomWidget({
        registry: registryWithSlots([], SLOTTED_PLUGIN, {
          type: 'object',
          properties: { mode: { type: 'array' } },
        }),
        dataOptions: { value: [revenue], mode: [ageRange] },
      });

      expect(panelsOf(sentDto)).toEqual([
        ['value', 1],
        ['mode', 1],
        ['filters', 0],
      ]);
    });

    it('posts an unregistered plugin widget with the caller keys, in the caller order', async () => {
      const { sentDto } = await addCustomWidget({
        registry: registryWithSlots(SLOTS),
        customWidgetType: 'unregistered-plugin',
        dataOptions: { value: [revenue], category: [ageRange] },
      });

      expect(panelsOf(sentDto)).toEqual([
        ['value', 1],
        ['category', 1],
        ['filters', 0],
      ]);
    });

    it('posts a registered plugin that declares no data panel with the caller keys', async () => {
      const { sentDto } = await addCustomWidget({
        registry: createTestWidgetRegistry(),
        customWidgetType: DEFAULT_PLUGIN,
        dataOptions: { value: [revenue], category: [ageRange] },
      });

      expect(panelsOf(sentDto)).toEqual([
        ['value', 1],
        ['category', 1],
        ['filters', 0],
      ]);
    });

    it('posts a chart widget with the panels its writer built', async () => {
      // A cartesian chart: its writer names the panels as Fusion does (`categories`, `values`,
      // `break by`), while its manifest declares the data options keys (`category`, `value`,
      // `breakBy`), so writing the declared slots for it would post six panels.
      const chartDto = (sampleEcommerceDashboard.widgets ?? []).find(
        (widget) => widget.oid === '6560ce3b6f1df500326a06a5',
      );
      if (!chartDto) throw new Error('No bar widget in the sample dashboard');
      const chartModel = widgetModelTranslator.fromWidgetDto(cloneDeep(chartDto));
      const restApi = echoingRestApi();

      await persistDashboardModelMiddleware({
        dashboardOid,
        action: {
          type: UseDashboardModelActionType.ADD_WIDGET,
          payload: { widget: chartModel },
        },
        restApi: restApi as never,
        sharedMode: false,
        appSettings: testAppSettings,
        themeSettings: testThemeSettings,
        widgetRegistry: builtInsOnly,
      });

      const sentDto = restApi.addWidgetToDashboard.mock.calls[0][1] as WidgetDto;
      const writtenByTranslator = widgetModelTranslator.toWidgetDto(
        chartModel,
        undefined,
        testThemeSettings,
        testAppSettings,
      );
      expect(sentDto.metadata.panels).toEqual(writtenByTranslator.metadata.panels);
    });
  });

  describe('UPDATE_WIDGET', () => {
    it('maps a title update to a title PATCH body', async () => {
      const restApi = {
        patchDashboard: vi.fn(),
        addWidgetToDashboard: vi.fn(),
        deleteWidgetFromDashboard: vi.fn(),
        patchWidgetInDashboard: vi.fn().mockResolvedValue(undefined),
      } satisfies Partial<RestApi>;

      const result = await persistDashboardModelMiddleware({
        dashboardOid,
        action: {
          type: UseDashboardModelActionType.UPDATE_WIDGET,
          payload: { widgetOid: 'widget-123', update: { title: 'New Title' } },
        },
        restApi: restApi as unknown as RestApi,
        sharedMode: false,
        appSettings: testAppSettings,
        themeSettings: testThemeSettings,
        widgetRegistry: builtInsOnly,
      });

      expect(restApi.patchWidgetInDashboard).toHaveBeenCalledWith(
        dashboardOid,
        'widget-123',
        { title: 'New Title' },
        false,
      );
      expect(result).toEqual({
        type: UseDashboardModelActionType.UPDATE_WIDGET,
        payload: { widgetOid: 'widget-123', update: { title: 'New Title' } },
      });
    });

    it('maps scrollerLocation update to options.previousScrollerLocation PATCH', async () => {
      const restApi = {
        patchDashboard: vi.fn(),
        addWidgetToDashboard: vi.fn(),
        deleteWidgetFromDashboard: vi.fn(),
        patchWidgetInDashboard: vi.fn().mockResolvedValue(undefined),
      };

      await persistDashboardModelMiddleware({
        dashboardOid,
        action: {
          type: UseDashboardModelActionType.UPDATE_WIDGET,
          payload: {
            widgetOid: 'w-a',
            update: { styleOptions: { navigator: { scrollerLocation: { min: 10, max: 90 } } } },
          },
        },
        restApi: restApi as never,
        sharedMode: false,
        appSettings: testAppSettings,
        themeSettings: testThemeSettings,
        widgetRegistry: builtInsOnly,
      });

      expect(restApi.patchWidgetInDashboard).toHaveBeenCalledWith(
        dashboardOid,
        'w-a',
        { options: { previousScrollerLocation: { min: 10, max: 90 } } },
        false,
      );
    });

    it('spreads partialDtoOptions.options so Fusion does not drop existing option fields', async () => {
      const existingOptions = { dashboardFiltersMode: 'select', selector: true } as const;
      const restApi = {
        patchDashboard: vi.fn(),
        addWidgetToDashboard: vi.fn(),
        deleteWidgetFromDashboard: vi.fn(),
        patchWidgetInDashboard: vi.fn().mockResolvedValue(undefined),
      };
      const modelWithOptions = {
        oid: dashboardOid,
        widgetsOptions: {
          'w-a': { partialDtoOptions: { options: existingOptions } },
        },
      };

      await persistDashboardModelMiddleware({
        dashboardOid,
        action: {
          type: UseDashboardModelActionType.UPDATE_WIDGET,
          payload: {
            widgetOid: 'w-a',
            update: { styleOptions: { navigator: { scrollerLocation: { min: 5, max: 95 } } } },
          },
        },
        restApi: restApi as never,
        sharedMode: false,
        appSettings: testAppSettings,
        themeSettings: testThemeSettings,
        widgetRegistry: builtInsOnly,
        model: modelWithOptions as never,
      });

      expect(restApi.patchWidgetInDashboard).toHaveBeenCalledWith(
        dashboardOid,
        'w-a',
        { options: { ...existingOptions, previousScrollerLocation: { min: 5, max: 95 } } },
        false,
      );
    });

    it('logs error and skips REST when the update has no DTO mapping', async () => {
      const restApi = {
        patchDashboard: vi.fn(),
        addWidgetToDashboard: vi.fn(),
        deleteWidgetFromDashboard: vi.fn(),
        patchWidgetInDashboard: vi.fn(),
      };
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

      await persistDashboardModelMiddleware({
        dashboardOid,
        action: {
          type: UseDashboardModelActionType.UPDATE_WIDGET,
          payload: { widgetOid: 'w-a', update: {} },
        },
        restApi: restApi as never,
        sharedMode: false,
        appSettings: testAppSettings,
        themeSettings: testThemeSettings,
        widgetRegistry: builtInsOnly,
      });

      expect(errorSpy).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE_WIDGET has no DTO mapping'),
        expect.anything(),
      );
      expect(restApi.patchWidgetInDashboard).not.toHaveBeenCalled();
      errorSpy.mockRestore();
    });

    it('roundtrip: patch emitted by middleware restores scrollerLocation via fromWidgetDto → toWidgetProps', async () => {
      // Widget at index 7 (chart/line) has navigator enabled in its style
      const baseWidgetDto = ecommerceWidgets()[7];
      const restApi = {
        patchDashboard: vi.fn(),
        addWidgetToDashboard: vi.fn(),
        deleteWidgetFromDashboard: vi.fn(),
        patchWidgetInDashboard: vi.fn().mockResolvedValue(undefined),
      };

      await persistDashboardModelMiddleware({
        dashboardOid,
        action: {
          type: UseDashboardModelActionType.UPDATE_WIDGET,
          payload: {
            widgetOid: baseWidgetDto.oid,
            update: { styleOptions: { navigator: { scrollerLocation: { min: 10, max: 90 } } } },
          },
        },
        restApi: restApi as never,
        sharedMode: false,
        appSettings: testAppSettings,
        themeSettings: testThemeSettings,
        widgetRegistry: builtInsOnly,
      });

      const [, , sentPatch] = restApi.patchWidgetInDashboard.mock.calls[0] as [
        string,
        string,
        { options: unknown },
      ];

      const patchedDto = { ...baseWidgetDto, options: sentPatch.options };
      const model = widgetModelTranslator.fromWidgetDto(patchedDto as never);
      const props = widgetModelTranslator.toWidgetProps(model);

      const navigator = (props as { styleOptions?: { navigator?: { scrollerLocation?: unknown } } })
        .styleOptions?.navigator;
      expect(navigator?.scrollerLocation).toEqual({ min: 10, max: 90 });
    });

    it('maps table column widths update to style.tableState.colResize PATCH', async () => {
      const baseWidgetDto = defined(
        ecommerceWidgets().find((widget) => widget.oid === '67111cb76ab71f0032d8599d'),
        'table widget',
      );
      const restApi = {
        patchDashboard: vi.fn(),
        addWidgetToDashboard: vi.fn(),
        deleteWidgetFromDashboard: vi.fn(),
        patchWidgetInDashboard: vi.fn().mockResolvedValue(undefined),
      };

      await persistDashboardModelMiddleware({
        dashboardOid,
        action: {
          type: UseDashboardModelActionType.UPDATE_WIDGET,
          payload: {
            widgetOid: baseWidgetDto.oid,
            update: { styleOptions: { columns: { widths: [120, 200] } } },
          },
        },
        restApi: restApi as never,
        sharedMode: false,
        appSettings: testAppSettings,
        themeSettings: testThemeSettings,
        widgetRegistry: builtInsOnly,
        model: {
          oid: dashboardOid,
          widgets: [{ oid: baseWidgetDto.oid, widgetType: 'chart', chartType: 'table' }],
          widgetsOptions: {
            [baseWidgetDto.oid]: {
              partialDtoOptions: { style: baseWidgetDto.style },
            },
          },
        } as never,
      });

      expect(restApi.patchWidgetInDashboard).toHaveBeenCalledWith(
        dashboardOid,
        baseWidgetDto.oid,
        {
          style: expect.objectContaining({
            tableState: expect.objectContaining({
              colResize: expect.objectContaining({
                columns: ['120px', '200px'],
                tableSize: 320,
              }),
            }),
          }),
        },
        false,
      );
    });

    it('updates colResize.tableSize to the sum of column widths so Fusion renders absolute px', async () => {
      const baseWidgetDto = defined(
        ecommerceWidgets().find((widget) => widget.oid === '67111cb76ab71f0032d8599d'),
        'table widget',
      );
      const restApi = {
        patchDashboard: vi.fn(),
        addWidgetToDashboard: vi.fn(),
        deleteWidgetFromDashboard: vi.fn(),
        patchWidgetInDashboard: vi.fn().mockResolvedValue(undefined),
      };
      const staleTableSize = 934;
      const baseTableStyle = baseWidgetDto.style as TableWidgetStyle;
      const styleWithStaleTableSize: TableWidgetStyle = {
        ...baseTableStyle,
        tableState: {
          ...baseTableStyle.tableState,
          colResize: {
            ...baseTableStyle.tableState?.colResize,
            columns: ['395px', '213px', '198px'],
            tableSize: staleTableSize,
          },
        },
      };

      await persistDashboardModelMiddleware({
        dashboardOid,
        action: {
          type: UseDashboardModelActionType.UPDATE_WIDGET,
          payload: {
            widgetOid: baseWidgetDto.oid,
            update: { styleOptions: { columns: { widths: [395, 213, 198] } } },
          },
        },
        restApi: restApi as never,
        sharedMode: false,
        appSettings: testAppSettings,
        themeSettings: testThemeSettings,
        widgetRegistry: builtInsOnly,
        model: {
          oid: dashboardOid,
          widgets: [{ oid: baseWidgetDto.oid, widgetType: 'chart', chartType: 'table' }],
          widgetsOptions: {
            [baseWidgetDto.oid]: {
              partialDtoOptions: { style: styleWithStaleTableSize },
            },
          },
        } as never,
      });

      expect(restApi.patchWidgetInDashboard).toHaveBeenCalledWith(
        dashboardOid,
        baseWidgetDto.oid,
        {
          style: expect.objectContaining({
            tableState: expect.objectContaining({
              colResize: expect.objectContaining({
                columns: ['395px', '213px', '198px'],
                tableSize: 806,
              }),
            }),
          }),
        },
        false,
      );
    });

    it('roundtrip: table column widths PATCH restores dataOptions column widths via fromWidgetDto', async () => {
      const baseWidgetDto = defined(
        ecommerceWidgets().find((widget) => widget.oid === '67111cb76ab71f0032d8599d'),
        'table widget',
      );
      const restApi = {
        patchDashboard: vi.fn(),
        addWidgetToDashboard: vi.fn(),
        deleteWidgetFromDashboard: vi.fn(),
        patchWidgetInDashboard: vi.fn().mockResolvedValue(undefined),
      };

      await persistDashboardModelMiddleware({
        dashboardOid,
        action: {
          type: UseDashboardModelActionType.UPDATE_WIDGET,
          payload: {
            widgetOid: baseWidgetDto.oid,
            update: { styleOptions: { columns: { widths: [120, 200] } } },
          },
        },
        restApi: restApi as never,
        sharedMode: false,
        appSettings: testAppSettings,
        themeSettings: testThemeSettings,
        widgetRegistry: builtInsOnly,
        model: {
          oid: dashboardOid,
          widgets: [{ oid: baseWidgetDto.oid, widgetType: 'chart', chartType: 'table' }],
          widgetsOptions: {
            [baseWidgetDto.oid]: {
              partialDtoOptions: { style: baseWidgetDto.style },
            },
          },
        } as never,
      });

      const [, , sentPatch] = restApi.patchWidgetInDashboard.mock.calls[0] as [
        string,
        string,
        { style: Record<string, unknown> },
      ];

      const patchedDto = { ...baseWidgetDto, style: sentPatch.style };
      const model = widgetModelTranslator.fromWidgetDto(patchedDto);
      const props = widgetModelTranslator.toTableProps(model);

      expect((props.dataOptions.columns[0] as { width?: number }).width).toBe(120);
      expect((props.dataOptions.columns[1] as { width?: number }).width).toBe(200);
    });

    it('drops a stale colResize.columns entry left over from a higher column count on merge', async () => {
      // Simulates a widget whose column count shrank since the last resize (e.g. a
      // column was removed): the stale DTO style still has 3 `colResize.columns`
      // entries, but the current update — and the widget's 2 enabled column panels —
      // only carry 2 widths.
      const baseWidgetDto = defined(
        ecommerceWidgets().find((widget) => widget.oid === '67111cb76ab71f0032d8599d'),
        'table widget',
      );
      const restApi = {
        patchDashboard: vi.fn(),
        addWidgetToDashboard: vi.fn(),
        deleteWidgetFromDashboard: vi.fn(),
        patchWidgetInDashboard: vi.fn().mockResolvedValue(undefined),
      };
      const baseTableStyle = baseWidgetDto.style as TableWidgetStyle;
      const styleWithStaleThreeColumnResize: TableWidgetStyle = {
        ...baseTableStyle,
        tableState: {
          ...baseTableStyle.tableState,
          colResize: {
            ...baseTableStyle.tableState?.colResize,
            columns: ['395px', '213px', '198px'],
            tableSize: 806,
          },
        },
      };

      await persistDashboardModelMiddleware({
        dashboardOid,
        action: {
          type: UseDashboardModelActionType.UPDATE_WIDGET,
          payload: {
            widgetOid: baseWidgetDto.oid,
            update: { styleOptions: { columns: { widths: [120, 200] } } },
          },
        },
        restApi: restApi as never,
        sharedMode: false,
        appSettings: testAppSettings,
        themeSettings: testThemeSettings,
        widgetRegistry: builtInsOnly,
        model: {
          oid: dashboardOid,
          widgets: [{ oid: baseWidgetDto.oid, widgetType: 'chart', chartType: 'table' }],
          widgetsOptions: {
            [baseWidgetDto.oid]: {
              partialDtoOptions: { style: styleWithStaleThreeColumnResize },
            },
          },
        } as never,
      });

      const [, , sentPatch] = restApi.patchWidgetInDashboard.mock.calls[0] as [
        string,
        string,
        { style: Record<string, unknown> },
      ];

      expect(restApi.patchWidgetInDashboard).toHaveBeenCalledWith(
        dashboardOid,
        baseWidgetDto.oid,
        {
          style: expect.objectContaining({
            tableState: expect.objectContaining({
              colResize: expect.objectContaining({
                columns: ['120px', '200px'],
                tableSize: 320,
              }),
            }),
          }),
        },
        false,
      );

      // Roundtrip: a leftover 3rd column entry would make `colResize.columns.length`
      // (3) mismatch the widget's enabled column count (2), causing
      // `extractTableColumnWidths` to discard all widths instead of just the stale one.
      const patchedDto = { ...baseWidgetDto, style: sentPatch.style };
      const model = widgetModelTranslator.fromWidgetDto(patchedDto);
      const props = widgetModelTranslator.toTableProps(model);

      expect(props.dataOptions.columns).toHaveLength(2);
      expect((props.dataOptions.columns[0] as { width?: number }).width).toBe(120);
      expect((props.dataOptions.columns[1] as { width?: number }).width).toBe(200);
    });

    it('maps a customOptions update to a customOptions PATCH', async () => {
      const restApi = {
        patchDashboard: vi.fn(),
        addWidgetToDashboard: vi.fn(),
        deleteWidgetFromDashboard: vi.fn(),
        patchWidgetInDashboard: vi.fn().mockResolvedValue(undefined),
      };

      await persistDashboardModelMiddleware({
        dashboardOid,
        action: {
          type: UseDashboardModelActionType.UPDATE_WIDGET,
          payload: { widgetOid: 'cw-a', update: { customOptions: { lastPage: 3 } } },
        },
        restApi: restApi as never,
        sharedMode: false,
        appSettings: testAppSettings,
        themeSettings: testThemeSettings,
        widgetRegistry: builtInsOnly,
      });

      expect(restApi.patchWidgetInDashboard).toHaveBeenCalledWith(
        dashboardOid,
        'cw-a',
        { customOptions: { lastPage: 3 } },
        false,
      );
    });

    it('merges customOptions into the current bag so other keys are not dropped', async () => {
      const restApi = {
        patchDashboard: vi.fn(),
        addWidgetToDashboard: vi.fn(),
        deleteWidgetFromDashboard: vi.fn(),
        patchWidgetInDashboard: vi.fn().mockResolvedValue(undefined),
      };
      const modelWithWidget = {
        oid: dashboardOid,
        widgets: [{ oid: 'cw-a', customOptions: { lastPage: 0, theme: 'dark' } }],
      };

      await persistDashboardModelMiddleware({
        dashboardOid,
        action: {
          type: UseDashboardModelActionType.UPDATE_WIDGET,
          payload: { widgetOid: 'cw-a', update: { customOptions: { lastPage: 7 } } },
        },
        restApi: restApi as never,
        sharedMode: false,
        appSettings: testAppSettings,
        themeSettings: testThemeSettings,
        widgetRegistry: builtInsOnly,
        model: modelWithWidget as never,
      });

      expect(restApi.patchWidgetInDashboard).toHaveBeenCalledWith(
        dashboardOid,
        'cw-a',
        { customOptions: { lastPage: 7, theme: 'dark' } },
        false,
      );
    });

    it('deep-merges a nested customOptions update into the current bag', async () => {
      const restApi = {
        patchDashboard: vi.fn(),
        addWidgetToDashboard: vi.fn(),
        deleteWidgetFromDashboard: vi.fn(),
        patchWidgetInDashboard: vi.fn().mockResolvedValue(undefined),
      };
      const modelWithWidget = {
        oid: dashboardOid,
        widgets: [{ oid: 'cw-a', customOptions: { view: { zoom: 1, center: 'auto' } } }],
      };

      await persistDashboardModelMiddleware({
        dashboardOid,
        action: {
          type: UseDashboardModelActionType.UPDATE_WIDGET,
          payload: { widgetOid: 'cw-a', update: { customOptions: { view: { zoom: 2 } } } },
        },
        restApi: restApi as never,
        sharedMode: false,
        appSettings: testAppSettings,
        themeSettings: testThemeSettings,
        widgetRegistry: builtInsOnly,
        model: modelWithWidget as never,
      });

      // Nested sibling keys (`center`) survive a partial nested update.
      expect(restApi.patchWidgetInDashboard).toHaveBeenCalledWith(
        dashboardOid,
        'cw-a',
        { customOptions: { view: { zoom: 2, center: 'auto' } } },
        false,
      );
    });

    it('roundtrip: customOptions PATCH restores via fromWidgetDto → toWidgetProps', async () => {
      const baseDto = ecommerceWidgets()[0];
      const customWidgetDto = {
        ...baseDto,
        oid: 'cw-1',
        type: 'my-plugin',
        style: {},
        customOptions: { lastPage: 0, theme: 'dark' },
      };
      const restApi = {
        patchDashboard: vi.fn(),
        addWidgetToDashboard: vi.fn(),
        deleteWidgetFromDashboard: vi.fn(),
        patchWidgetInDashboard: vi.fn().mockResolvedValue(undefined),
      };

      await persistDashboardModelMiddleware({
        dashboardOid,
        action: {
          type: UseDashboardModelActionType.UPDATE_WIDGET,
          payload: { widgetOid: 'cw-1', update: { customOptions: { lastPage: 3 } } },
        },
        restApi: restApi as never,
        sharedMode: false,
        appSettings: testAppSettings,
        themeSettings: testThemeSettings,
        widgetRegistry: builtInsOnly,
        model: {
          oid: dashboardOid,
          widgets: [{ oid: 'cw-1', customOptions: customWidgetDto.customOptions }],
        } as never,
      });

      const [, , sentPatch] = restApi.patchWidgetInDashboard.mock.calls[0] as [
        string,
        string,
        { customOptions: Record<string, unknown> },
      ];

      const patchedDto = { ...customWidgetDto, customOptions: sentPatch.customOptions };
      const model = widgetModelTranslator.fromWidgetDto(patchedDto);
      const props = widgetModelTranslator.toWidgetProps(model);

      expect((props as { customOptions?: Record<string, unknown> }).customOptions).toEqual({
        lastPage: 3,
        theme: 'dark',
      });
    });

    it('maps a custom-widget styleOptions update to a style PATCH, merging current style', async () => {
      const restApi = {
        patchDashboard: vi.fn(),
        addWidgetToDashboard: vi.fn(),
        deleteWidgetFromDashboard: vi.fn(),
        patchWidgetInDashboard: vi.fn().mockResolvedValue(undefined),
      };

      await persistDashboardModelMiddleware({
        dashboardOid,
        action: {
          type: UseDashboardModelActionType.UPDATE_WIDGET,
          payload: { widgetOid: 'cw-a', update: { styleOptions: { rowsPerPage: 20 } } },
        },
        restApi: restApi as never,
        sharedMode: false,
        appSettings: testAppSettings,
        themeSettings: testThemeSettings,
        widgetRegistry: builtInsOnly,
        model: {
          oid: dashboardOid,
          widgets: [{ oid: 'cw-a', widgetType: 'custom', styleOptions: { theme: 'dark' } }],
        } as never,
      });

      expect(restApi.patchWidgetInDashboard).toHaveBeenCalledWith(
        dashboardOid,
        'cw-a',
        { style: { theme: 'dark', rowsPerPage: 20 } },
        false,
      );
    });

    it('deep-merges a nested custom-widget styleOptions update into the current style', async () => {
      const restApi = {
        patchDashboard: vi.fn(),
        addWidgetToDashboard: vi.fn(),
        deleteWidgetFromDashboard: vi.fn(),
        patchWidgetInDashboard: vi.fn().mockResolvedValue(undefined),
      };

      await persistDashboardModelMiddleware({
        dashboardOid,
        action: {
          type: UseDashboardModelActionType.UPDATE_WIDGET,
          payload: {
            widgetOid: 'cw-a',
            update: { styleOptions: { pagination: { currentPage: 3 } } },
          },
        },
        restApi: restApi as never,
        sharedMode: false,
        appSettings: testAppSettings,
        themeSettings: testThemeSettings,
        widgetRegistry: builtInsOnly,
        model: {
          oid: dashboardOid,
          widgets: [
            {
              oid: 'cw-a',
              widgetType: 'custom',
              styleOptions: { pagination: { currentPage: 1, location: 'left' } },
            },
          ],
        } as never,
      });

      // Nested sibling keys (`location`) survive a partial nested update.
      expect(restApi.patchWidgetInDashboard).toHaveBeenCalledWith(
        dashboardOid,
        'cw-a',
        { style: { pagination: { currentPage: 3, location: 'left' } } },
        false,
      );
    });

    it('does not produce a style PATCH for non-custom widgets', async () => {
      const restApi = {
        patchDashboard: vi.fn(),
        addWidgetToDashboard: vi.fn(),
        deleteWidgetFromDashboard: vi.fn(),
        patchWidgetInDashboard: vi.fn(),
      };
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

      await persistDashboardModelMiddleware({
        dashboardOid,
        action: {
          type: UseDashboardModelActionType.UPDATE_WIDGET,
          payload: { widgetOid: 'chart-a', update: { styleOptions: { rowsPerPage: 20 } } },
        },
        restApi: restApi as never,
        sharedMode: false,
        appSettings: testAppSettings,
        themeSettings: testThemeSettings,
        widgetRegistry: builtInsOnly,
        model: {
          oid: dashboardOid,
          widgets: [{ oid: 'chart-a', widgetType: 'chart', styleOptions: {} }],
        } as never,
      });

      expect(restApi.patchWidgetInDashboard).not.toHaveBeenCalled();
      expect(errorSpy).toHaveBeenCalledWith(
        expect.stringContaining('UPDATE_WIDGET has no DTO mapping'),
        expect.anything(),
      );
      errorSpy.mockRestore();
    });

    it('roundtrip: styleOptions PATCH restores via fromWidgetDto → toWidgetProps', async () => {
      const baseDto = ecommerceWidgets()[0];
      const customWidgetDto = {
        ...baseDto,
        oid: 'cw-1',
        type: 'my-plugin',
        style: { theme: 'dark' },
      };
      const restApi = {
        patchDashboard: vi.fn(),
        addWidgetToDashboard: vi.fn(),
        deleteWidgetFromDashboard: vi.fn(),
        patchWidgetInDashboard: vi.fn().mockResolvedValue(undefined),
      };

      await persistDashboardModelMiddleware({
        dashboardOid,
        action: {
          type: UseDashboardModelActionType.UPDATE_WIDGET,
          payload: { widgetOid: 'cw-1', update: { styleOptions: { rowsPerPage: 20 } } },
        },
        restApi: restApi as never,
        sharedMode: false,
        appSettings: testAppSettings,
        themeSettings: testThemeSettings,
        widgetRegistry: builtInsOnly,
        model: {
          oid: dashboardOid,
          widgets: [{ oid: 'cw-1', widgetType: 'custom', styleOptions: { theme: 'dark' } }],
        } as never,
      });

      const [, , sentPatch] = restApi.patchWidgetInDashboard.mock.calls[0] as [
        string,
        string,
        { style: Record<string, unknown> },
      ];

      const patchedDto = { ...customWidgetDto, style: sentPatch.style };
      const model = widgetModelTranslator.fromWidgetDto(patchedDto);
      const props = widgetModelTranslator.toWidgetProps(model);

      expect((props as { styleOptions?: Record<string, unknown> }).styleOptions).toMatchObject({
        theme: 'dark',
        rowsPerPage: 20,
      });
    });
  });

  describe('data-source fallback on ADD_WIDGET through widget abilities', () => {
    const dashboardDataSource = {
      title: 'Sample ECommerce',
      type: 'elasticube',
      id: 'localhost_aSampleIAAaECommerce',
      address: 'LocalHost',
    } as const;
    const ownDataSource = {
      title: 'Own Source',
      type: 'elasticube',
      id: 'localhost_aOwnSource',
      address: 'LocalHost',
    } as const;

    /** Persists one widget through a real registry and returns the data source sent in the DTO. */
    const sentDataSourceOf = async (newWidget: WidgetModel) => {
      const restApi = {
        patchDashboard: vi.fn(),
        addWidgetToDashboard: vi
          .fn()
          .mockImplementation((_oid: string, dto: WidgetDto) =>
            Promise.resolve({ ...dto, oid: 'server-oid' }),
          ),
        deleteWidgetFromDashboard: vi.fn(),
      };
      await persistDashboardModelMiddleware({
        dashboardOid,
        action: { type: UseDashboardModelActionType.ADD_WIDGET, payload: newWidget },
        restApi: restApi as never,
        sharedMode: false,
        appSettings: testAppSettings,
        themeSettings: testThemeSettings,
        widgetRegistry: createTestWidgetRegistry(),
        dashboardDataSource,
      });
      return (restApi.addWidgetToDashboard.mock.calls[0][1] as WidgetDto).datasource;
    };

    it('falls back to the dashboard data source for a plugin that declares data "none"', async () => {
      const newWidget = widgetModelTranslator.fromWidgetProps(customWidgetProps(STATIC_PLUGIN));

      expect(await sentDataSourceOf(newWidget)).toMatchObject({ id: dashboardDataSource.id });
    });

    it('falls back to the dashboard data source for the tabber (data "none"; before, none)', async () => {
      const newWidget = widgetModelTranslator.fromWidgetProps(customWidgetProps(TABBER));

      expect(await sentDataSourceOf(newWidget)).toMatchObject({ id: dashboardDataSource.id });
    });

    it('sends the own data source of a plugin without a declaration, as before', async () => {
      const newWidget = widgetModelTranslator.fromWidgetProps(
        customWidgetProps(DEFAULT_PLUGIN, { dataSource: ownDataSource }),
      );

      expect(await sentDataSourceOf(newWidget)).toMatchObject({ id: ownDataSource.id });
    });

    it('keeps the own data source of a filter widget that has one', async () => {
      const newWidget = widgetModelTranslator.fromWidgetProps({
        id: 'temp-filter',
        widgetType: 'filter',
        attribute: DM.Commerce.AgeRange,
        filterType: 'members',
        isMultiselect: false,
        dataSource: ownDataSource,
      });

      expect(await sentDataSourceOf(newWidget)).toMatchObject({ id: ownDataSource.id });
    });

    it('falls back for a filter widget without its own data source', async () => {
      const newWidget = widgetModelTranslator.fromWidgetProps({
        id: 'temp-filter',
        widgetType: 'filter',
        attribute: DM.Commerce.AgeRange,
        filterType: 'members',
        isMultiselect: false,
      });

      expect(await sentDataSourceOf(newWidget)).toMatchObject({ id: dashboardDataSource.id });
    });
  });

  describe("a widget's own filters", () => {
    const pivotDto = (): WidgetDto =>
      cloneDeep(defined(samplePivotDashboard.widgets, 'sample pivot widgets')[0]);
    const restApiMock = () => ({
      patchDashboard: vi.fn(),
      addWidgetToDashboard: vi.fn(),
      deleteWidgetFromDashboard: vi.fn(),
      patchWidgetInDashboard: vi.fn(),
      updateWidgetInDashboardLegacy: vi.fn().mockResolvedValue(undefined),
    });
    const brandFilter = filterFactory.members(DM.Brand.Brand, ['Apple'], { guid: 'brand' });

    it('saves them as the filters panel, the saved panels kept, with the legacy widget API', async () => {
      const dto = pivotDto();
      const restApi = restApiMock();
      const update = { filters: [brandFilter] };

      const result = await persistDashboardModelMiddleware({
        dashboardOid,
        action: {
          type: UseDashboardModelActionType.UPDATE_WIDGET,
          payload: { widgetOid: dto.oid, update },
        },
        restApi: restApi as never,
        sharedMode: true,
        appSettings: testAppSettings,
        themeSettings: testThemeSettings,
        widgetRegistry: builtInsOnly,
        model: {
          oid: dashboardOid,
          widgets: [widgetModelTranslator.fromWidgetDto(dto)],
          widgetsOptions: translateWidgetsOptions([dto]),
        } as never,
      });

      expect(restApi.patchWidgetInDashboard).not.toHaveBeenCalled();
      expect(restApi.updateWidgetInDashboardLegacy).toHaveBeenCalledTimes(1);
      const [sentOid, sentWidgetOid, body, sentSharedMode] =
        restApi.updateWidgetInDashboardLegacy.mock.calls[0];
      expect([sentOid, sentWidgetOid, sentSharedMode]).toEqual([dashboardOid, dto.oid, true]);
      expect(Object.keys(body)).toEqual(['metadata']);
      const { panels } = (body as WidgetDto).metadata;
      expect(panels.find((panel) => panel.name === 'filters')?.items).toEqual([brandFilter.jaql()]);
      const instanceIdsOf = (widget: WidgetDto, name: string) =>
        widget.metadata.panels
          .find((panel) => panel.name === name)
          ?.items.map((item) => item.instanceid);
      expect(instanceIdsOf(body as WidgetDto, 'rows')).toEqual(instanceIdsOf(dto, 'rows'));
      expect((result.payload as { widgetDto?: WidgetDto }).widgetDto?.metadata).toEqual(
        (body as WidgetDto).metadata,
      );
    });

    it("keeps the saved widget's other metadata keys: the server replaces the whole metadata", async () => {
      const dto = pivotDto();
      const rowItem = defined(
        dto.metadata.panels.find((panel) => panel.name === 'rows'),
        'rows',
      ).items[0];
      dto.metadata.drillHistory = [cloneDeep(rowItem)];
      dto.metadata.usedFormulasMapping = { 'formula-1': ['rows'] };
      const restApi = restApiMock();

      await persistDashboardModelMiddleware({
        dashboardOid,
        action: {
          type: UseDashboardModelActionType.UPDATE_WIDGET,
          payload: { widgetOid: dto.oid, update: { filters: [brandFilter] } },
        },
        restApi: restApi as never,
        sharedMode: true,
        appSettings: testAppSettings,
        themeSettings: testThemeSettings,
        widgetRegistry: builtInsOnly,
        model: {
          oid: dashboardOid,
          widgets: [widgetModelTranslator.fromWidgetDto(dto)],
          widgetsOptions: translateWidgetsOptions([dto]),
        } as never,
      });

      const [, , body] = restApi.updateWidgetInDashboardLegacy.mock.calls[0];
      const { metadata } = body as WidgetDto;
      expect(metadata.drillHistory).toEqual(dto.metadata.drillHistory);
      expect(metadata.usedFormulasMapping).toEqual(dto.metadata.usedFormulasMapping);
      expect(metadata.panels.find((panel) => panel.name === 'filters')?.items).toEqual([
        brandFilter.jaql(),
      ]);
    });

    describe('saved filters the model does not hold', () => {
      const savedItem = (
        column: string,
        filter: Record<string, unknown>,
        extra: Partial<PanelItem> = {},
      ): PanelItem => ({
        jaql: {
          table: 'Commerce',
          column,
          dim: `[Commerce.${column}]`,
          datatype: 'text',
          title: column,
          filter,
        },
        instanceid: `saved-${column}`,
        ...extra,
      });
      const genderDisabled = savedItem('Gender', { members: ['Male'] }, { disabled: true });
      const condition = savedItem('Condition', { members: ['New'] });
      const conditionWithBackground = savedItem('Condition', {
        members: ['New'],
        filter: { members: ['New', 'Used'] },
      });

      const writtenFiltersOf = async (
        savedFilters: PanelItem[],
        filtersOf: (loaded: Filter[]) => Filter[],
      ) => {
        const dto = pivotDto();
        const filtersPanel = defined(
          dto.metadata.panels.find((panel) => panel.name === 'filters'),
          'filters panel',
        );
        filtersPanel.items = savedFilters;
        const widget = widgetModelTranslator.fromWidgetDto(dto);
        const restApi = restApiMock();
        await persistDashboardModelMiddleware({
          dashboardOid,
          action: {
            type: UseDashboardModelActionType.UPDATE_WIDGET,
            payload: { widgetOid: dto.oid, update: { filters: filtersOf(widget.filters ?? []) } },
          },
          restApi: restApi as never,
          sharedMode: true,
          appSettings: testAppSettings,
          themeSettings: testThemeSettings,
          widgetRegistry: builtInsOnly,
          model: {
            oid: dashboardOid,
            widgets: [widget],
            widgetsOptions: translateWidgetsOptions([dto]),
          } as never,
        });
        const [, , body] = restApi.updateWidgetInDashboardLegacy.mock.calls[0];
        return (body as WidgetDto).metadata.panels.find((panel) => panel.name === 'filters')?.items;
      };

      it('keeps a disabled filter, and an unchanged one as saved, when a filter is added', async () => {
        const items = await writtenFiltersOf([genderDisabled, condition], (loaded) => [
          ...loaded,
          brandFilter,
        ]);

        expect(items).toEqual([genderDisabled, condition, brandFilter.jaql()]);
      });

      // as the Fusion widget editor adds a filter on a field with a disabled one
      it('replaces a disabled filter in its place, enabled, when a filter is added on its field', async () => {
        const gender = filterFactory.members(DM.Commerce.Gender, ['Female']);
        const items = await writtenFiltersOf([genderDisabled, condition], (loaded) => [
          ...loaded,
          gender,
        ]);

        expect(items).toEqual([
          {
            ...genderDisabled,
            jaql: { ...genderDisabled.jaql, filter: { members: ['Female'] } },
            disabled: false,
          },
          condition,
        ]);
      });

      it('keeps the nested form of a filter with a background filter it holds unchanged', async () => {
        const items = await writtenFiltersOf([conditionWithBackground], (loaded) => {
          // loading reads the filter and its background filter as two filters
          expect(loaded).toHaveLength(2);
          return [...loaded, brandFilter];
        });

        expect(items).toEqual([conditionWithBackground, brandFilter.jaql()]);
      });

      // as the Fusion member editor edits a filter with a background filter
      it('keeps the background filter, nested, when the filter members are edited', async () => {
        const items = await writtenFiltersOf(
          [conditionWithBackground, genderDisabled],
          (loaded) => [
            filterFactory.members(DM.Commerce.Condition, ['Used'], { guid: loaded[0].config.guid }),
            loaded[1],
          ],
        );

        expect(items).toEqual([
          {
            ...conditionWithBackground,
            jaql: {
              ...conditionWithBackground.jaql,
              filter: { members: ['Used'], filter: { members: ['New', 'Used'] } },
            },
          },
          genderDisabled,
        ]);
      });

      it('keeps the background filter, nested, when every member is included', async () => {
        const items = await writtenFiltersOf([conditionWithBackground], (loaded) => [
          filterFactory.members(DM.Commerce.Condition, [], { guid: loaded[0].config.guid }),
          loaded[1],
        ]);

        expect(items).toEqual([
          {
            ...conditionWithBackground,
            jaql: {
              ...conditionWithBackground.jaql,
              filter: {
                explicit: false,
                multiSelection: true,
                all: true,
                filter: { members: ['New', 'Used'] },
              },
            },
          },
        ]);
      });

      it('edits a saved filter the model changed in its place, keeping its keys', async () => {
        const newCondition = filterFactory.members(DM.Commerce.Condition, ['Used']);
        const items = await writtenFiltersOf([condition, genderDisabled], () => [newCondition]);

        expect(items).toEqual([
          { ...condition, jaql: { ...condition.jaql, filter: { members: ['Used'] } } },
          genderDisabled,
        ]);
      });
    });

    it('logs a failed write without failing the update', async () => {
      const dto = pivotDto();
      const failure = new Error('forbidden');
      const restApi = {
        ...restApiMock(),
        updateWidgetInDashboardLegacy: vi.fn().mockRejectedValue(failure),
      };
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

      const result = await persistDashboardModelMiddleware({
        dashboardOid,
        action: {
          type: UseDashboardModelActionType.UPDATE_WIDGET,
          payload: { widgetOid: dto.oid, update: { filters: [] } },
        },
        restApi: restApi as never,
        sharedMode: false,
        appSettings: testAppSettings,
        themeSettings: testThemeSettings,
        widgetRegistry: builtInsOnly,
        model: { oid: dashboardOid, widgets: [widgetModelTranslator.fromWidgetDto(dto)] } as never,
      });

      expect(errorSpy).toHaveBeenCalledWith(
        'Failed to update widget filters in dashboard:',
        failure.message,
      );
      expect(result.type).toBe(UseDashboardModelActionType.UPDATE_WIDGET);
      errorSpy.mockRestore();
    });
  });

  describe('filter widgets', () => {
    // A widget read from a saved dashboard: its data source is complete.
    const savedDataSource = {
      title: 'Sample ECommerce',
      type: 'elasticube',
      id: 'localhost_aSampleIAAaECommerce',
      address: 'LocalHost',
    } as const;
    const filterWidgetOf = (oid: string): WidgetModel => ({
      ...widgetModelTranslator.fromWidgetProps({
        id: oid,
        widgetType: 'filter',
        dataSource: savedDataSource,
        attribute: DM.Commerce.AgeRange,
        filterType: 'members',
        isMultiselect: true,
      }),
      oid,
    });

    const prependedLayout = (widgetId: string): WidgetsPanelColumnLayout => ({
      columns: [
        {
          widthPercentage: 100,
          rows: [
            { cells: [{ widgetId, widthPercentage: 100 }] },
            { cells: [{ widgetId: 'existing', widthPercentage: 100 }] },
          ],
        },
      ],
    });

    it('saves a filter widget update as its whole metadata and style with the legacy widget API', async () => {
      const restApi = {
        patchDashboard: vi.fn(),
        addWidgetToDashboard: vi.fn(),
        deleteWidgetFromDashboard: vi.fn(),
        patchWidgetInDashboard: vi.fn(),
        updateWidgetInDashboardLegacy: vi.fn().mockResolvedValue(undefined),
      };
      const update = {
        filterWidget: {
          dimensions: [
            { attribute: DM.Commerce.AgeRange, filterType: 'members' as const },
            { attribute: DM.Commerce.Gender, filterType: 'members' as const },
          ],
        },
      };

      const result = await persistDashboardModelMiddleware({
        dashboardOid,
        action: {
          type: UseDashboardModelActionType.UPDATE_WIDGET,
          payload: { widgetOid: 'fw', update },
        },
        restApi: restApi as never,
        sharedMode: true,
        appSettings: testAppSettings,
        themeSettings: testThemeSettings,
        widgetRegistry: builtInsOnly,
        model: {
          oid: dashboardOid,
          widgets: [filterWidgetOf('fw')],
          widgetsOptions: {
            fw: { partialDtoOptions: { style: { createdByCrossFiltering: true } } },
          },
        } as never,
      });

      expect(restApi.patchWidgetInDashboard).not.toHaveBeenCalled();
      expect(restApi.updateWidgetInDashboardLegacy).toHaveBeenCalledTimes(1);
      const [sentOid, sentWidgetOid, body, sentSharedMode] =
        restApi.updateWidgetInDashboardLegacy.mock.calls[0];
      expect([sentOid, sentWidgetOid, sentSharedMode]).toEqual([dashboardOid, 'fw', true]);
      expect(Object.keys(body)).toEqual(['metadata', 'style']);
      const dimensionItems = (body as WidgetDto).metadata.panels.find(
        (panel) => panel.name === 'dimension',
      )?.items;
      expect(dimensionItems?.map(({ jaql }) => ('dim' in jaql ? jaql.dim : undefined))).toEqual([
        DM.Commerce.AgeRange.expression,
        DM.Commerce.Gender.expression,
      ]);
      // The mark kept in the widget options is written back with the style.
      expect((body as WidgetDto).style).toMatchObject({ createdByCrossFiltering: true });

      const { widgetDto } = (result as { payload: { widgetDto?: WidgetDto } }).payload;
      expect(widgetDto?.metadata).toEqual((body as WidgetDto).metadata);
      expect(widgetDto?.style).toEqual((body as WidgetDto).style);
      expect(result).toMatchObject({
        type: UseDashboardModelActionType.UPDATE_WIDGET,
        payload: { widgetOid: 'fw', update },
      });
    });

    it('saves a title of a filter widget update with the widget PATCH as well', async () => {
      const restApi = {
        patchDashboard: vi.fn(),
        addWidgetToDashboard: vi.fn(),
        deleteWidgetFromDashboard: vi.fn(),
        patchWidgetInDashboard: vi.fn().mockResolvedValue(undefined),
        updateWidgetInDashboardLegacy: vi.fn().mockResolvedValue(undefined),
      };

      await persistDashboardModelMiddleware({
        dashboardOid,
        action: {
          type: UseDashboardModelActionType.UPDATE_WIDGET,
          payload: {
            widgetOid: 'fw',
            update: { title: 'Filters', filterWidget: { filterType: 'condition' } },
          },
        },
        restApi: restApi as never,
        sharedMode: false,
        appSettings: testAppSettings,
        themeSettings: testThemeSettings,
        widgetRegistry: builtInsOnly,
        model: { oid: dashboardOid, widgets: [filterWidgetOf('fw')] } as never,
      });

      expect(restApi.updateWidgetInDashboardLegacy).toHaveBeenCalledTimes(1);
      expect(restApi.patchWidgetInDashboard).toHaveBeenCalledWith(
        dashboardOid,
        'fw',
        { title: 'Filters' },
        false,
      );
    });

    it('logs a failed legacy write without failing the update', async () => {
      const failure = new Error('forbidden');
      const restApi = {
        patchDashboard: vi.fn(),
        addWidgetToDashboard: vi.fn(),
        deleteWidgetFromDashboard: vi.fn(),
        patchWidgetInDashboard: vi.fn(),
        updateWidgetInDashboardLegacy: vi.fn().mockRejectedValue(failure),
      };
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

      const result = await persistDashboardModelMiddleware({
        dashboardOid,
        action: {
          type: UseDashboardModelActionType.UPDATE_WIDGET,
          payload: { widgetOid: 'fw', update: { filterWidget: { filterType: 'condition' } } },
        },
        restApi: restApi as never,
        sharedMode: false,
        appSettings: testAppSettings,
        themeSettings: testThemeSettings,
        widgetRegistry: builtInsOnly,
        model: { oid: dashboardOid, widgets: [filterWidgetOf('fw')] } as never,
      });
      await vi.waitFor(() =>
        expect(errorSpy).toHaveBeenCalledWith(
          'Failed to update filter widget in dashboard:',
          failure.message,
        ),
      );

      expect(result.type).toBe(UseDashboardModelActionType.UPDATE_WIDGET);
      errorSpy.mockRestore();
    });

    it('does not use the legacy widget API for a filter widget update of a widget that is not a filter widget', async () => {
      const restApi = {
        patchDashboard: vi.fn(),
        addWidgetToDashboard: vi.fn(),
        deleteWidgetFromDashboard: vi.fn(),
        patchWidgetInDashboard: vi.fn(),
        updateWidgetInDashboardLegacy: vi.fn(),
      };
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

      const result = await persistDashboardModelMiddleware({
        dashboardOid,
        action: {
          type: UseDashboardModelActionType.UPDATE_WIDGET,
          payload: { widgetOid: 'w-a', update: { filterWidget: { filterType: 'condition' } } },
        },
        restApi: restApi as never,
        sharedMode: false,
        appSettings: testAppSettings,
        themeSettings: testThemeSettings,
        widgetRegistry: builtInsOnly,
        model: { oid: dashboardOid, widgets: [createWidgetModel('w-a')] } as never,
      });

      expect(restApi.updateWidgetInDashboardLegacy).not.toHaveBeenCalled();
      expect((result.payload as { widgetDto?: WidgetDto }).widgetDto).toBeUndefined();
      errorSpy.mockRestore();
    });

    it('saves no layout for a new filter widget: the server places it first in the top row', async () => {
      const restApi = {
        patchDashboard: vi.fn().mockRejectedValue(new Error('forbidden')),
        addWidgetToDashboard: vi
          .fn()
          .mockImplementation((_oid: string, dto: WidgetDto) =>
            Promise.resolve({ ...dto, oid: 'server-filter-oid' }),
          ),
        deleteWidgetFromDashboard: vi.fn().mockResolvedValue(undefined),
      };

      const result = await persistDashboardModelMiddleware({
        dashboardOid,
        action: {
          type: UseDashboardModelActionType.ADD_WIDGET,
          payload: {
            widget: filterWidgetOf('temp-filter'),
            widgetsPanelLayout: prependedLayout('temp-filter'),
          },
        },
        restApi: restApi as never,
        sharedMode: false,
        appSettings: testAppSettings,
        themeSettings: testThemeSettings,
        widgetRegistry: builtInsOnly,
      });

      expect(restApi.patchDashboard).not.toHaveBeenCalled();
      expect(restApi.deleteWidgetFromDashboard).not.toHaveBeenCalled();
      expect(result).toMatchObject({
        type: UseDashboardModelActionType.ADD_WIDGET,
        payload: {
          widget: expect.objectContaining({ oid: 'server-filter-oid' }),
          widgetsPanelLayout: prependedLayout('server-filter-oid'),
        },
      });
    });

    it('saves the layout of a new filter widget placed anywhere else', async () => {
      const restApi = {
        patchDashboard: vi.fn().mockResolvedValue(undefined),
        addWidgetToDashboard: vi
          .fn()
          .mockImplementation((_oid: string, dto: WidgetDto) =>
            Promise.resolve({ ...dto, oid: 'server-filter-oid' }),
          ),
        deleteWidgetFromDashboard: vi.fn().mockResolvedValue(undefined),
      };
      const appendedLayout = (widgetId: string): WidgetsPanelColumnLayout => ({
        columns: [
          {
            widthPercentage: 100,
            rows: [
              { cells: [{ widgetId: 'existing', widthPercentage: 100 }] },
              { cells: [{ widgetId, widthPercentage: 100 }] },
            ],
          },
        ],
      });

      await persistDashboardModelMiddleware({
        dashboardOid,
        action: {
          type: UseDashboardModelActionType.ADD_WIDGET,
          payload: {
            widget: filterWidgetOf('temp-filter'),
            widgetsPanelLayout: appendedLayout('temp-filter'),
          },
        },
        restApi: restApi as never,
        sharedMode: false,
        appSettings: testAppSettings,
        themeSettings: testThemeSettings,
        widgetRegistry: builtInsOnly,
      });

      expect(restApi.patchDashboard).toHaveBeenCalledTimes(1);
      const [, patch] = restApi.patchDashboard.mock.calls[0];
      expect(JSON.stringify(patch.layout)).toContain('server-filter-oid');
    });

    it('removes any other new widget when its layout cannot be saved', async () => {
      const failure = new Error('forbidden');
      const restApi = {
        patchDashboard: vi.fn().mockRejectedValue(failure),
        addWidgetToDashboard: vi
          .fn()
          .mockImplementation((_oid: string, dto: WidgetDto) =>
            Promise.resolve({ ...dto, oid: 'server-chart-oid' }),
          ),
        deleteWidgetFromDashboard: vi.fn().mockResolvedValue(undefined),
      };

      await expect(
        persistDashboardModelMiddleware({
          dashboardOid,
          action: {
            type: UseDashboardModelActionType.ADD_WIDGET,
            payload: {
              widget: createWidgetModel('temp-chart'),
              widgetsPanelLayout: prependedLayout('temp-chart'),
            },
          },
          restApi: restApi as never,
          sharedMode: false,
          appSettings: testAppSettings,
          themeSettings: testThemeSettings,
          widgetRegistry: builtInsOnly,
        }),
      ).rejects.toBe(failure);
      expect(restApi.deleteWidgetFromDashboard).toHaveBeenCalledWith(
        dashboardOid,
        'server-chart-oid',
        false,
      );
    });
  });
});
