import type { FunctionComponent } from 'react';
import { useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { getDataSourceName } from '@sisense/sdk-data';

import { useWidgetHeaderInfoButton } from '@/domains/widgets/shared/widget-header/features/use-widget-header-info-button';
import { useWidgetHeaderMenu } from '@/domains/widgets/shared/widget-header/features/use-widget-header-menu';
import { useWidgetHeaderTitle } from '@/domains/widgets/shared/widget-header/features/use-widget-header-title';
import { useWidgetDefinitionRegistry } from '@/domains/widgets/widget-definitions';
import { abilitiesOfKey, customWidgetKey } from '@/domains/widgets/widget-identity';
import { useSisenseContext } from '@/infra/contexts/sisense-context/sisense-context';
import { asSisenseComponent } from '@/infra/decorators/component-decorators/as-sisense-component';
import { withErrorBoundary } from '@/infra/decorators/component-decorators/with-error-boundary';
import ErrorBoundaryBox from '@/infra/error-boundary/error-boundary-box';
import type {
  CustomVisualizationProps,
  VisualizationStateUpdate,
} from '@/infra/plugins/widget-plugins/types';
import {
  DynamicSizeContainer,
  withWidgetHeaderHeight,
} from '@/shared/components/dynamic-size-container';

import { useTrackWidgetInit } from '../../hooks/use-track-widget-init';
import { getWidgetEntityId } from '../../hooks/widget-entity-id';
import { getCustomWidgetName, getWidgetTitle } from '../../hooks/widget-tracking-adapters';
import { WidgetContainer } from '../../shared/widget-container';
import { toCustomBodyProps } from './custom-body-props';
import type { CustomWidgetProps } from './types';
import { useCustomWidgetCsvDownload } from './use-custom-widget-csv-download.js';
import { useCustomWidgetExcelDownload } from './use-custom-widget-excel-download.js';

/**
 * Component that renders a custom widget.
 */
export const CustomWidget: FunctionComponent<CustomWidgetProps> = asSisenseComponent({
  componentName: 'CustomWidget',
})((widgetProps: CustomWidgetProps) => {
  useTrackWidgetInit({
    widgetType: 'custom',
    widgetName: getCustomWidgetName(widgetProps),
    widgetTitle: getWidgetTitle(widgetProps),
    entityId: getWidgetEntityId(widgetProps, 'custom', getCustomWidgetName(widgetProps)),
  });
  const { t } = useTranslation();
  const registry = useWidgetDefinitionRegistry();
  const { app } = useSisenseContext();

  const CustomVisualizationToRender = registry.getComponent(widgetProps.customWidgetType);

  const CustomVisualizationWithErrorBoundary = useMemo(() => {
    if (!CustomVisualizationToRender) return null;
    return withErrorBoundary({
      componentName: 'CustomVisualization',
    })(CustomVisualizationToRender as FunctionComponent<CustomVisualizationProps>);
  }, [CustomVisualizationToRender]);

  const dataSource = widgetProps.dataSource ?? app?.defaultDataSource;
  // The widget `onChange` carries change events; the plugin gets an adapter instead.
  const { description, onChange } = widgetProps;
  const handleVisualizationStateChange = useCallback(
    (update: VisualizationStateUpdate) =>
      onChange?.({ type: 'visualizationState/changed', payload: update }),
    [onChange],
  );

  const containerSize = useMemo(
    () => ({
      ...(widgetProps.styleOptions?.width ? { width: widgetProps.styleOptions.width } : null),
      ...(widgetProps.styleOptions?.height ? { height: widgetProps.styleOptions.height } : null),
    }),
    [widgetProps.styleOptions?.width, widgetProps.styleOptions?.height],
  );

  const { headerConfig: headerConfigWithCsvDownload } = useCustomWidgetCsvDownload({
    dataSource,
    dataOptions: widgetProps.dataOptions,
    filters: widgetProps.filters,
    highlights: widgetProps.highlights,
    title: widgetProps.title,
    config: widgetProps.config,
  });

  const { headerConfig: headerConfigWithExcelDownload } = useCustomWidgetExcelDownload({
    baseHeaderConfig: headerConfigWithCsvDownload,
    title: widgetProps.title,
    dataOptions: widgetProps.dataOptions,
    dataSource,
    config: widgetProps.config,
    id: widgetProps.id,
    customWidgetType: widgetProps.customWidgetType,
    filters: widgetProps.filters,
  });

  const headerConfigWithTitle = useWidgetHeaderTitle(headerConfigWithExcelDownload, {
    title: widgetProps.title,
    styleOptions: widgetProps.styleOptions?.header,
    onChange,
  });
  const headerConfigWithInfoButton = useWidgetHeaderInfoButton(headerConfigWithTitle, {
    styleOptions: widgetProps.styleOptions?.header,
    dataSetName: dataSource && getDataSourceName(dataSource),
    description,
  });
  const fullHeaderConfig = useWidgetHeaderMenu(headerConfigWithInfoButton);

  // The plugin's declared size; an unregistered plugin gets the unknown widget size.
  const chartDefaultSize = abilitiesOfKey(customWidgetKey(widgetProps.customWidgetType), registry)
    .layout.defaultSize;
  const wrapperDefaultSize = useMemo(
    () => withWidgetHeaderHeight(chartDefaultSize),
    [chartDefaultSize],
  );

  return (
    <DynamicSizeContainer size={containerSize} defaultSize={wrapperDefaultSize}>
      <WidgetContainer styleOptions={widgetProps.styleOptions} headerConfig={fullHeaderConfig}>
        {CustomVisualizationWithErrorBoundary ? (
          <DynamicSizeContainer defaultSize={chartDefaultSize}>
            {(size) => (
              <CustomVisualizationWithErrorBoundary
                {...toCustomBodyProps(widgetProps, {
                  dataSource,
                  onVisualizationStateChange: handleVisualizationStateChange,
                  size,
                  onDataPointClick: widgetProps.onDataPointClick,
                  onDataPointContextMenu: widgetProps.onDataPointContextMenu,
                  onDataPointsSelected: widgetProps.onDataPointsSelected,
                })}
              />
            )}
          </DynamicSizeContainer>
        ) : (
          <ErrorBoundaryBox
            error={t('customWidgets.registerPrompt', {
              customWidgetType: widgetProps.customWidgetType,
            })}
          />
        )}
      </WidgetContainer>
    </DynamicSizeContainer>
  );
});
