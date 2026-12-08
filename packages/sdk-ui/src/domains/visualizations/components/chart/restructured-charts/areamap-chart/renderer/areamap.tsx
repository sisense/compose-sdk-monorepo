import { useMemo } from 'react';
import { useCallback } from 'react';

import type { ChartRendererProps } from '@/domains/visualizations/components/chart/types.js';
import { getPaletteColor } from '@/domains/visualizations/core/chart-data-options/coloring/utils.js';
import type {
  AreamapChartDataOptionsInternal,
  ChartDataOptionsInternal,
} from '@/domains/visualizations/core/chart-data-options/types.js';
import { getDataOptionTitle } from '@/domains/visualizations/core/chart-data-options/utils.js';
import type { ChartData } from '@/domains/visualizations/core/chart-data/types.js';
import type { DesignOptions } from '@/domains/visualizations/core/chart-options-processor/translations/types.js';
import { useThemeContext } from '@/infra/contexts/theme-provider';
import type { AreamapDataPointEventHandler } from '@/props.js';

import type { AreamapChartDesignOptions, AreamapData, GeoDataElement } from '../types.js';
import { AreamapMap } from './areamap-map.js';
import { getAreamapDataPoint } from './areamap-utils.js';
import { useGeoJson } from './use-geo-json.js';

/**
 * Props of {@link Areamap}.
 */
export type AreamapProps = {
  chartData: AreamapData;
  dataOptions: AreamapChartDataOptionsInternal;
  designOptions: AreamapChartDesignOptions;
  onDataPointClick?: AreamapDataPointEventHandler;
};

/**
 * Renders the areamap chart: loads the GeoJSON of the map type and draws each area filled with its
 * data color.
 *
 * Without a `color` data option, every area with data gets the theme's first palette color.
 *
 * @param props - The chart data, data and design options, and the click handler.
 * @returns The map, once its GeoJSON has loaded.
 */
export const Areamap: React.FC<AreamapProps> = (props) => {
  const { chartData, dataOptions, designOptions, onDataPointClick } = props;
  const { themeSettings } = useThemeContext();
  const { geoJson } = useGeoJson(designOptions.mapType);

  const geoData = useMemo(() => {
    if (!dataOptions.color) {
      return chartData.geoData.map((dataItem) => ({
        ...dataItem,
        color: getPaletteColor(themeSettings.palette.variantColors, 0),
      }));
    }
    return chartData.geoData;
  }, [chartData.geoData, dataOptions, themeSettings]);

  const onAreaClickHandler = useCallback(
    (geoDataElement: GeoDataElement, event: MouseEvent) => {
      if (!onDataPointClick) {
        return;
      }
      const areamapDataPoint = getAreamapDataPoint(geoDataElement, dataOptions);
      onDataPointClick(areamapDataPoint, event);
    },
    [dataOptions, onDataPointClick],
  );

  return (
    <>
      {geoJson && (
        <AreamapMap
          geoJson={geoJson}
          geoData={geoData}
          dataOptions={{
            originalValueTitle: dataOptions.color ? getDataOptionTitle(dataOptions.color) : '',
            onAreaClick: onAreaClickHandler,
          }}
          mapType={designOptions.mapType}
        />
      )}
    </>
  );
};

/**
 * Checks whether chart data is areamap data.
 *
 * @param chartData - The chart data.
 * @returns `true` for areamap data with geo data.
 */
export const isAreamapData = (chartData: ChartData): chartData is AreamapData => {
  return chartData.type === 'areamap' && 'geoData' in chartData;
};

const isAreamapDataOptions = (
  dataOptions: ChartDataOptionsInternal,
): dataOptions is AreamapChartDataOptionsInternal => {
  return 'geo' in dataOptions;
};

const isAreamapChartDesignOptions = (
  designOptions: DesignOptions,
): designOptions is AreamapChartDesignOptions => {
  return 'mapType' in designOptions;
};

/**
 * Checks whether chart renderer props are areamap props: areamap data, data options with `geo` and
 * design options with a map type.
 *
 * @param props - The chart renderer props.
 * @returns `true` when the props can render an {@link Areamap}.
 */
export const isAreamapProps = (props: ChartRendererProps): props is AreamapProps =>
  !!props.chartData &&
  isAreamapData(props.chartData) &&
  isAreamapDataOptions(props.dataOptions) &&
  isAreamapChartDesignOptions(props.designOptions);
