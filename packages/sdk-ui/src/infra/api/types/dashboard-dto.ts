import type {
  FilterJaql,
  FilterRelationsModel,
  FilterRelationsModelNode,
  JaqlDataSource,
} from '@sisense/sdk-data';

import type { DashboardUserAuth } from '@/infra/app/settings/types/role-manifest';
import type { AnyObject } from '@/shared/utils/utility-types';

import type { WidgetDto } from '../../../domains/widgets/components/widget-by-id/types';

/** Dashboard layout as returned by the REST API. */
export type LayoutDto = {
  columns?: {
    width: number;
    cells?: {
      subcells: {
        /** Omitted by Fusion for single-widget layouts; defaults to 100 during translation. */
        width?: number;
        elements: {
          height: number | string;
          widgetid: string;
          minWidth: number;
          maxWidth: number;
          minHeight: number;
          maxHeight: number;
        }[];
      }[];
    }[];
  }[];
};

/** Dashboard filter as returned by the REST API. */
export type FilterDto = {
  isCascading?: false;
  jaql: FilterJaql & AnyObject;
  instanceid?: string;
  disabled?: boolean;
  locked?: boolean;
};

type CascadeLevel = FilterJaql & { instanceid?: string };

/** Cascading dashboard filter as returned by the REST API. */
export type CascadingFilterDto = {
  isCascading: true;
  levels: CascadeLevel[];
  instanceid?: string;
  disabled?: boolean;
  locked?: boolean;
};

/** Dashboard style settings as returned by the REST API. */
export type DashboardStyleDto = {
  palette?: {
    name: string;
    colors: string[];
  };
  paletteId?: string;
};

/**
 * Checks whether a dashboard filter DTO is a cascading filter.
 *
 * @param filter - The dashboard filter DTO.
 * @returns True if the filter is a cascading filter.
 */
export const isCascadingFilterDto = (
  filter: FilterDto | CascadingFilterDto,
): filter is CascadingFilterDto => {
  return 'levels' in filter && filter.isCascading === true;
};

/** Dashboard settings as returned by the REST API. */
export type DashboardSettings = {
  autoUpdateOnFiltersChange?: boolean;
  useAcceleration?: boolean;
  aiAssistantEnabled?: boolean;
  managedByTool?: string;
};

/**
 * @sisenseInternal
 */
export type DashboardDto = {
  oid: string;
  title: string;
  datasource: JaqlDataSource;
  widgets?: WidgetDto[];
  filters?: Array<FilterDto | CascadingFilterDto>;
  filterRelations?: {
    datasource: string;
    filterRelations: FilterRelationsModel | FilterRelationsModelNode;
  }[];
  layout?: LayoutDto;
  style?: DashboardStyleDto;
  settings?: DashboardSettings;
  /**
   * Contains the current user's authorization for this dashboard.
   * May be absent on older Sisense V1 responses that do not return `userAuth`.
   */
  userAuth?: DashboardUserAuth;
} & AnyObject;
