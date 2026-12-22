import type { DeepRequired } from 'ts-essentials';

import type {
  DashboardByIdConfig,
  DashboardConfig,
  EditModeConfig,
  WidgetsPanelConfig,
} from './types.js';

export const DEFAULT_DASHBOARD_CONFIG: DeepRequired<
  Omit<DashboardConfig, 'widgetsPanel' | 'tabbers' | 'header'> & {
    widgetsPanel: Omit<WidgetsPanelConfig, 'editMode'> & {
      editMode: Omit<EditModeConfig, 'isEditing'>;
    };
  }
> = {
  filtersPanel: {
    visible: true,
    collapsedInitially: false,
    persistCollapsedStateToLocalStorage: false,
    showFilterIconInToolbar: false,
    updateOnEveryChange: true,
    actions: {
      addFilter: {
        enabled: false,
        multiSelect: {
          visible: true,
        },
        ranking: {
          visible: true,
        },
      },
      editFilter: {
        enabled: false,
        multiSelect: {
          visible: true,
        },
        ranking: {
          visible: true,
        },
      },
      deleteFilter: {
        enabled: false,
      },
      reorderFilters: {
        enabled: false,
      },
      lockFilter: {
        enabled: true,
      },
      convertToWidget: {
        enabled: false,
      },
      toggleFilter: {
        visible: true,
      },
      expandFilter: {
        visible: true,
      },
      toggleUpdateOnEveryChange: {
        enabled: false,
      },
    },
  },
  toolbar: {
    visible: true,
  },
  widgetsPanel: {
    responsive: false,
    editMode: {
      deleteWidget: { enabled: true },
      lockFilterWidget: { enabled: true, hiddenHeaderItemIds: [] },
      duplicateWidget: { enabled: false },
      renameWidget: { enabled: false },
      enabled: false,
      showDragHandleIcon: true,
      applyChangesAsBatch: {
        enabled: true,
        historyLimit: 20,
      },
    },
    actions: {
      downloadCsv: { enabled: false },
      downloadExcel: { enabled: false },
    },
  },
};

export const DEFAULT_DASHBOARD_BY_ID_CONFIG: DeepRequired<
  Omit<DashboardByIdConfig, 'widgetsPanel' | 'tabbers' | 'header'> & {
    widgetsPanel: Omit<WidgetsPanelConfig, 'editMode'> & {
      editMode: Omit<EditModeConfig, 'isEditing'>;
    };
  }
> = {
  ...DEFAULT_DASHBOARD_CONFIG,
  filtersPanel: {
    ...DEFAULT_DASHBOARD_CONFIG.filtersPanel,
    actions: {
      ...DEFAULT_DASHBOARD_CONFIG.filtersPanel.actions,
      lockFilter: { enabled: false },
    },
  },
  persist: false,
  sharedMode: false,
};
