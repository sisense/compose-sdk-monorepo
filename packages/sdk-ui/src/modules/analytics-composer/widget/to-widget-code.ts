import {
  isChartWidgetProps,
  isCustomWidgetProps,
  isPivotTableWidgetProps,
} from '@/domains/widgets/components/widget-by-id/utils.js';
import type { WidgetProps } from '@/domains/widgets/components/widget/types';
import { TranslatableError } from '@/infra/translation/translatable-error';
import type { ChartType } from '@/types';

import { generateCode } from '../code/generate-code.js';
import { stringifyFilters } from '../code/stringify-filters.js';
import {
  removeDefaultDataOptionsProps,
  removeDefaultStyleOptionsProps,
  stringifyProps,
} from '../code/stringify-props.js';
import {
  stringifyDataOptions,
  stringifyDataSource,
  stringifyExtraImports,
} from '../code/stringify-props.js';
import { CODE_TEMPLATES_INDENT } from '../common/constants.js';
import { checkIfMeasuresExist, validateChartType } from '../common/utils.js';
import type {
  ByIdWidgetCodeParams,
  ChartWidgetCodeProps,
  ClientSideWidgetCodeParams,
  CustomWidgetCodeProps,
  PivotTableWidgetCodeProps,
  TemplateKeyMapByWidgetType,
  UiFramework,
} from '../types.js';
import type { CodeTemplateKey } from '../types.js';

const widgetByIdTemplateKeys: CodeTemplateKey[] = ['executeQueryByWidgetIdTmpl', 'widgetByIdTmpl'];
const widgetTemplateKey: CodeTemplateKey = 'chartWidgetTmpl';
const pivotTableWidgetTemplateKey: CodeTemplateKey = 'pivotTableWidgetTmpl';
const customWidgetTemplateKey: CodeTemplateKey = 'customWidgetTmpl';

const stringifyChartType = (chartType: ChartType): string => {
  return chartType;
};

/**
 * Generates the code of a widget loaded by its ID.
 *
 * @param params - The dashboard and widget IDs, the UI framework, and whether to render the chart
 *   (`WidgetById`) or only execute its query.
 * @returns The generated code.
 */
export const toWidgetCodeById = (params: ByIdWidgetCodeParams): string => {
  const { dashboardOid, widgetOid, uiFramework = 'react', includeChart = true } = params;
  const codeProps = { dashboardOid, widgetOid };
  const templateKey = widgetByIdTemplateKeys[Number(includeChart)];
  return generateCode(templateKey, codeProps, uiFramework);
};

/**
 * Generates the code of a chart, pivot table or custom widget from its props.
 *
 * @param widgetProps - The widget props.
 * @param uiFramework - The UI framework for the generated code.
 * @param templateKeyMap - The code template to use for each widget type.
 * @param removeDefaultProps - Whether to leave out data and style options that equal the defaults.
 * @returns The generated code.
 * @throws TranslatableError for any other widget type, or a chart type that is not supported.
 */
export const getWidgetCode = (
  widgetProps: WidgetProps,
  uiFramework: UiFramework,
  templateKeyMap: TemplateKeyMapByWidgetType,
  removeDefaultProps?: boolean,
): string => {
  if (isChartWidgetProps(widgetProps)) {
    validateChartType(widgetProps.chartType);
    const hasMeasures = checkIfMeasuresExist(widgetProps);
    const codeProps: ChartWidgetCodeProps = {
      idString: widgetProps.id,
      widgetTypeString: 'chart',
      titleString: widgetProps.title,
      dataSourceString: stringifyDataSource(widgetProps.dataSource),
      chartTypeString: stringifyChartType(widgetProps.chartType),
      dataOptionsString: stringifyDataOptions(
        removeDefaultProps
          ? removeDefaultDataOptionsProps(widgetProps.dataOptions, widgetProps.chartType)
          : widgetProps.dataOptions,
      ),
      filtersString: stringifyFilters(widgetProps.filters),
      componentString: 'ChartWidget',
      extraImportsString: stringifyExtraImports(widgetProps.filters || [], hasMeasures),
      styleOptionsString: stringifyProps(
        removeDefaultProps
          ? removeDefaultStyleOptionsProps(widgetProps.styleOptions || {}, widgetProps.chartType)
          : widgetProps.styleOptions || {},
        CODE_TEMPLATES_INDENT,
      ),
      drilldownOptionsString: stringifyProps(
        widgetProps.drilldownOptions || {},
        CODE_TEMPLATES_INDENT,
      ),
    };
    return generateCode(templateKeyMap.chart, codeProps, uiFramework);
  }

  if (isPivotTableWidgetProps(widgetProps)) {
    const hasMeasures = checkIfMeasuresExist(widgetProps);
    const codeProps: PivotTableWidgetCodeProps = {
      idString: widgetProps.id,
      widgetTypeString: 'pivot',
      titleString: widgetProps.title,
      dataSourceString: stringifyDataSource(widgetProps.dataSource),
      dataOptionsString: stringifyProps(
        removeDefaultProps
          ? removeDefaultDataOptionsProps(widgetProps.dataOptions, widgetProps.widgetType)
          : widgetProps.dataOptions,
      ),
      filtersString: stringifyFilters(widgetProps.filters),
      componentString: 'PivotTableWidget',
      extraImportsString: stringifyExtraImports(widgetProps.filters || [], hasMeasures),
      styleOptionsString: stringifyProps(
        removeDefaultProps
          ? removeDefaultStyleOptionsProps(widgetProps.styleOptions || {}, widgetProps.widgetType)
          : widgetProps.styleOptions || {},
        CODE_TEMPLATES_INDENT,
      ),
    };
    return generateCode(templateKeyMap.pivot, codeProps, uiFramework);
  }

  if (isCustomWidgetProps(widgetProps)) {
    if (!templateKeyMap.custom) {
      return '/** Custom widget code not supported yet */';
    }
    const codeProps: CustomWidgetCodeProps = {
      customWidgetTypeString: widgetProps.customWidgetType,
      titleString: widgetProps.title ?? '',
      dataSourceString: stringifyDataSource(widgetProps.dataSource),
      dataOptionsString: stringifyProps(widgetProps.dataOptions, CODE_TEMPLATES_INDENT),
      filtersString: stringifyFilters(widgetProps.filters),
      extraImportsString: stringifyExtraImports(widgetProps.filters || []),
      styleOptionsString: stringifyProps(widgetProps.styleOptions || {}, CODE_TEMPLATES_INDENT),
      customOptionsString: stringifyProps(widgetProps.customOptions || {}, CODE_TEMPLATES_INDENT),
    };
    return generateCode(templateKeyMap.custom, codeProps, uiFramework);
  }

  throw new TranslatableError('errors.otherWidgetTypesNotSupported');
};

/**
 * Generates the code of a client-side widget from its props.
 *
 * @param params - The widget props, the UI framework, and whether to leave out default options.
 * @returns The generated code.
 */
export const toWidgetCodeClientSide = (params: ClientSideWidgetCodeParams): string => {
  const { widgetProps, uiFramework = 'react', removeDefaultProps = false } = params;
  const templateKeyMap: TemplateKeyMapByWidgetType = {
    chart: widgetTemplateKey,
    pivot: pivotTableWidgetTemplateKey,
    custom: customWidgetTemplateKey,
  };
  return getWidgetCode(widgetProps, uiFramework, templateKeyMap, removeDefaultProps);
};
