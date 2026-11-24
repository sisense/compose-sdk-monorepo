import { useCallback } from 'react';

import type { DataSource, Filter } from '@sisense/sdk-data';
import { filterFactory } from '@sisense/sdk-data';
import delay from 'lodash-es/delay';

import { mergeFilters } from '@/domains/widgets/components/widget-by-id/utils.js';

import { useSisenseContext } from '../../../../../../../infra/contexts/sisense-context/sisense-context.js';
import type { QueryDescription } from '../../../../../../query-execution/core/execute-query.js';
import { executeQuery } from '../../../../../../query-execution/core/execute-query.js';
import type { ScattermapChartDataOptionsInternal } from '../../../../../core/chart-data-options/types.js';
import {
  isMeasureColumn,
  translateColumnToAttribute,
} from '../../../../../core/chart-data-options/utils.js';
import type { ScattermapChartLocation } from '../../../../../core/chart-data/types.js';
import { splitLocationName } from '../utils/location.js';
import { createScattermapTooltip, TooltipShowDetails } from '../utils/tooltip.js';

const TOOLTIP_DETAILS_LOADING_MINIMAL_DELAY = 600;
const TOOLTIP_DETAILS_QUERY_COUNT = 11;

export type TooltipOptions = {
  content: string;
  postponedContent?: Promise<string>;
};

type TooltipHandler = (location: ScattermapChartLocation) => TooltipOptions;

export const useTooltipHandler = ({
  dataOptions,
  dataSource,
  filters = [],
}: {
  dataOptions: ScattermapChartDataOptionsInternal;
  dataSource: DataSource | null;
  filters?: Filter[];
}): TooltipHandler => {
  const { app } = useSisenseContext();

  const loadTooltipDetails = useCallback(
    async (locationName: ScattermapChartLocation['name']) => {
      if (!app || !dataOptions.details || isMeasureColumn(dataOptions.details)) return [];

      const locationFilters = dataOptions.locations.map((locationDataOption, index) => {
        const attribute = translateColumnToAttribute(locationDataOption);
        const locationValue = splitLocationName(locationName)[index];
        return filterFactory.members(attribute, [locationValue]);
      });

      const detailsQuery: QueryDescription = {
        dataSource,
        dimensions: [translateColumnToAttribute(dataOptions.details)],
        filters: mergeFilters(filters, locationFilters),
        count: TOOLTIP_DETAILS_QUERY_COUNT,
      } as QueryDescription;
      const detailsData = await executeQuery(detailsQuery, app);

      return detailsData.rows.map(([cell]) => cell.text);
    },
    [app, dataOptions, dataSource, filters],
  );

  const tooltipHandler: TooltipHandler = useCallback(
    (location) => {
      // handles case with no "details"
      if (
        !dataOptions.details ||
        (dataOptions.details && !isMeasureColumn(dataOptions.details) && !dataSource)
      ) {
        return {
          content: createScattermapTooltip(location, dataOptions),
        };
      }

      // handles case with already available measure "details"
      if (isMeasureColumn(dataOptions.details)) {
        return {
          content: createScattermapTooltip(location, dataOptions, TooltipShowDetails.YES),
        };
      }

      // handles case with fetching "details" data
      const delayPromise = new Promise((resolve) =>
        delay(resolve, TOOLTIP_DETAILS_LOADING_MINIMAL_DELAY),
      );
      const postponedContent = Promise.all([loadTooltipDetails(location.name), delayPromise]).then(
        ([detailsItems]) =>
          createScattermapTooltip(
            { ...location, details: detailsItems as string[] },
            dataOptions,
            TooltipShowDetails.YES,
          ),
      );
      return {
        content: createScattermapTooltip(location, dataOptions, TooltipShowDetails.LOADING),
        postponedContent,
      };
    },
    [dataOptions, dataSource, loadTooltipDetails],
  );

  return tooltipHandler;
};
