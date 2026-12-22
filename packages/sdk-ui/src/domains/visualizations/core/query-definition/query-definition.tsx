import { type CSSProperties, type FunctionComponent, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type { useExecuteQuery } from '@/domains/query-execution/hooks/use-execute-query/use-execute-query';
import type { ExecuteQueryParams } from '@/domains/query-execution/types';
import { getTranslatedDataOptions } from '@/domains/visualizations/components/chart/helpers/use-translated-data-options.js';
import { getTableAttributesAndMeasures } from '@/domains/visualizations/components/table/hooks/use-table-data';
import type { PivotTableWidgetProps } from '@/domains/widgets/components/pivot-table-widget/types';
import { useThemeContext } from '@/infra/contexts/theme-provider';
import type { ChartProps, PivotTableProps } from '@/props';

import { translateTableDataOptions } from '../chart-data-options/translate-data-options';
import { translateColumnToAttribute, translateColumnToMeasure } from '../chart-data-options/utils';
import { appendCustomPills, customPillsToViewModel } from './custom-pills';
import { DEFAULT_MAX_VISIBLE_PILLS, splitCollapsedView } from './query-definition-collapse';
import { QUERY_DEFINITION_ROW_GAP } from './query-definition-overflow';
import { QUERY_DEFINITION_TEXT_STYLE } from './query-definition-style-constants';
import {
  overflowCountStyle,
  QUERY_DEFINITION_ROW_HEIGHT,
  QueryOverflowIndicator,
} from './query-overflow-indicator';
import { baseQueryParamsToViewModel } from './query-params-to-view-model';
import { QueryPill } from './query-pill';
import type { QueryDefinitionCustomPill, QueryDefinitionViewModel } from './types';
import { useQueryDefinitionOverflow } from './use-query-definition-overflow';

export { DEFAULT_MAX_VISIBLE_PILLS };

const EXPANDER_BUTTON_COLOR_STYLE = { color: 'inherit' as const };

const CONNECTOR_CLASS = 'csdk-select-none';

/** The props of a pivot table: of the `PivotTable` component or of a pivot table widget. */
type PivotTablePropsInput = PivotTableProps | PivotTableWidgetProps;

/** Keeps a connector ("by", "where") at its natural width in a single row. */
const ROW_CONNECTOR_STYLE: CSSProperties = { flex: '0 0 auto', whiteSpace: 'nowrap' };

/** A pill in a single row, allowed to shrink (and ellipsize) when it alone exceeds the row. */
const ROW_PILL_STYLE: CSSProperties = { display: 'flex', flex: '0 1 auto', minWidth: 0 };

/**
 * Off-screen layer that lays out every item at natural width so they can be measured.
 * Not `display: none` (nothing would be measured) and out of flow (it must not affect the row).
 */
const MEASURE_LAYER_STYLE: CSSProperties = {
  position: 'absolute',
  top: 0,
  left: 0,
  display: 'flex',
  alignItems: 'center',
  gap: QUERY_DEFINITION_ROW_GAP,
  width: 'max-content',
  visibility: 'hidden',
  pointerEvents: 'none',
};

type ItemLayout = 'wrap' | 'row' | 'measure';

/** A pill in the measure layer: natural width, never shrunk. */
const MEASURE_PILL_STYLE: CSSProperties = { display: 'flex', flex: '0 0 auto' };

/**
 * Props for the QueryDefinition component.
 *
 * @sisenseInternal
 */
export interface QueryDefinitionProps {
  /**
   * Chart props (uses getTranslatedDataOptions internally), pivot table props (of the `PivotTable`
   * component or of a pivot table widget: rows and columns become dimensions, values become
   * measures), or query params (same shape as {@link useExecuteQuery}).
   */
  query: ExecuteQueryParams | ChartProps | PivotTablePropsInput;
  /**
   * Extra pills appended after chips derived from {@link QueryDefinitionProps.query}.
   * Presentation (`label`, `color`, `pin`) lives on each item — not a parallel override map.
   */
  customPills?: readonly QueryDefinitionCustomPill[];
  /** When true (default), pills show JSON tooltip on hover. */
  showTooltip?: boolean;
  /**
   * Optional DOM box to clamp tooltips (e.g. chart card). Omit for viewport-only — the component
   * root is only one row tall and must not be used as boundary (breaks vertical placement).
   */
  tooltipBoundaryElement?: HTMLElement | null;
  /**
   * Maximum number of characters shown in each pill label before truncation (default `25`).
   * Pass `0` to show the full label.
   */
  maxPillLength?: number;
  /**
   * Pill density. `'compact'` fits pills to a single line of body text, for example a
   * "+N filters" pill inline with a sentence. Applies to every pill in the row.
   *
   * @default 'default'
   */
  pillSize?: 'default' | 'compact';
  /**
   * Maximum number of pills shown before “Show N more”.
   * Defaults to {@link DEFAULT_MAX_VISIBLE_PILLS} when omitted.
   */
  maxVisiblePills?: number;
  /**
   * What happens when the pills do not fit the available width. `'wrap'` flows them onto further
   * lines. With `'collapse'` the row never wraps and has a fixed height: pills that do not fit are
   * replaced by a "+N" indicator whose tooltip lists them, and a single pill that is too wide is
   * ellipsized; `maxVisiblePills` and “Show N more” do not apply, as the width
   * decides how many pills are shown, and `maxPillLength` defaults to `0` (labels are ellipsized
   * by width instead).
   *
   * @default 'wrap'
   */
  overflow?: 'wrap' | 'collapse';
}

/** What {@link QueryDefinitionProps.query} accepts. */
type QueryDefinitionInput = QueryDefinitionProps['query'];

function isChartPropsInput(input: QueryDefinitionInput): input is ChartProps {
  return 'chartType' in input && 'dataOptions' in input && typeof input.chartType === 'string';
}

/**
 * Tells pivot table props, of the component (`dataSet`) or of the widget (`dataSource`), from
 * chart props and query params. Pivot table props have no field of their own to go by, so this
 * reads as a pivot table whatever has `dataOptions` set and is none of:
 *
 * - chart props (a `chartType`);
 * - query params (`dimensions` or `measures` set), even with `dataOptions` beside them;
 * - a widget of another kind (a `widgetType` other than `'pivot'`).
 *
 * Known limit: props of the `Table` component passed without a `chartType`
 * (`dataOptions: { columns }`) have the shape of a pivot table with column fields only, and are
 * read as one — every column, measures included, becomes a dimension. Pass a table as chart props
 * with `chartType: 'table'`.
 *
 * @param input - Any input of the component.
 * @returns `true` when the input is read as pivot table props.
 */
function isPivotTablePropsInput(input: QueryDefinitionInput): input is PivotTablePropsInput {
  if (isChartPropsInput(input)) {
    return false;
  }
  if (
    ('dimensions' in input && input.dimensions != null) ||
    ('measures' in input && input.measures != null)
  ) {
    return false;
  }
  if ('widgetType' in input && input.widgetType !== 'pivot') {
    return false;
  }
  return 'dataOptions' in input && input.dataOptions != null;
}

function chartPropsToQueryParams({
  dataOptions,
  chartType,
  filters,
}: ChartProps): ExecuteQueryParams {
  if (chartType === 'table' && 'columns' in dataOptions) {
    const { attributes: dimensions, measures } = getTableAttributesAndMeasures(
      translateTableDataOptions(dataOptions),
    );
    return { dimensions, measures, filters };
  }
  const { attributes: dimensions, measures } = getTranslatedDataOptions(dataOptions, chartType);
  return { dimensions, measures, filters };
}

/**
 * Lists what a pivot table queries, the way the pivot table's own query does: the fields on rows
 * and then on columns are the dimensions, and the values are the measures.
 *
 * @param props - Pivot table props, of the component or of the widget.
 * @returns The query params the pills are built from.
 */
function pivotTablePropsToQueryParams(props: PivotTablePropsInput): ExecuteQueryParams {
  const { rows = [], columns = [], values = [] } = props.dataOptions;
  return {
    dimensions: [...rows, ...columns].map(translateColumnToAttribute),
    measures: values.map(translateColumnToMeasure),
    filters: props.filters,
  };
}

/**
 * Turns any accepted input into the query params the pills are built from.
 *
 * @param input - Chart props, pivot table props, or query params.
 * @returns The query params; query params are returned as they are.
 */
function toQueryParams(input: QueryDefinitionInput): ExecuteQueryParams {
  if (isChartPropsInput(input)) {
    return chartPropsToQueryParams(input);
  }
  if (isPivotTablePropsInput(input)) {
    return pivotTablePropsToQueryParams(input);
  }
  return input;
}

/**
 * Read-only query definition as colored pills above the widget.
 * Order: Measures → Dimensions → Filters → customPills; collapsed to {@link QueryDefinitionProps.maxVisiblePills} with “Show N more” / “Show less”.
 *
 * @sisenseInternal
 * @param props - The query, chart props or pivot table props to describe, extra pills, and the
 *   collapse and tooltip settings.
 * @returns The pill row, or `null` when the query has nothing to show.
 */
export const QueryDefinition: FunctionComponent<QueryDefinitionProps> = (props) => {
  const {
    query: queryInput,
    customPills,
    showTooltip = true,
    tooltipBoundaryElement,
    maxPillLength: maxPillLengthProp,
    maxVisiblePills = DEFAULT_MAX_VISIBLE_PILLS,
    overflow = 'wrap',
    ...presentation
  } = props;
  const { t } = useTranslation();
  const { themeSettings } = useThemeContext();
  const [expanded, setExpanded] = useState(false);

  const viewModel = useMemo(() => {
    return appendCustomPills(
      baseQueryParamsToViewModel(toQueryParams(queryInput), t),
      customPillsToViewModel(customPills, t),
    );
  }, [queryInput, customPills, t]);

  const { visible, moreCount } = useMemo(
    () => splitCollapsedView(viewModel, maxVisiblePills),
    [viewModel, maxVisiblePills],
  );
  const collapseToRow = overflow === 'collapse';
  const maxPillLength = maxPillLengthProp ?? (collapseToRow ? 0 : 25);
  const showExpander = !collapseToRow && moreCount > 0;
  const displayItems = expanded || !showExpander ? viewModel : visible;
  const { rowRef, measureRef, fit } = useQueryDefinitionOverflow(viewModel, collapseToRow);

  const renderItems = (items: QueryDefinitionViewModel, layout: ItemLayout) =>
    items.map((item, index) => {
      const key =
        item.type === 'connector' ? `connector-${index}-${item.label}` : item.id ?? `pill-${index}`;
      const content =
        item.type === 'connector' ? (
          <span
            key={key}
            className={CONNECTOR_CLASS}
            style={layout === 'wrap' ? undefined : ROW_CONNECTOR_STYLE}
          >
            {item.label === 'by'
              ? t('queryDefinition.connectorBy')
              : item.label === 'where'
              ? t('queryDefinition.connectorWhere')
              : item.label}
          </span>
        ) : (
          <QueryPill
            key={key}
            item={item}
            showTooltip={showTooltip && layout !== 'measure'}
            tooltipBoundaryElement={tooltipBoundaryElement}
            maxLength={maxPillLength}
            size={presentation.pillSize}
            truncateToWidth={layout === 'row'}
          />
        );
      return item.type === 'pill' && layout !== 'wrap' ? (
        <span key={key} style={layout === 'row' ? ROW_PILL_STYLE : MEASURE_PILL_STYLE}>
          {content}
        </span>
      ) : (
        content
      );
    });

  if (viewModel.length === 0) {
    return null;
  }

  if (collapseToRow) {
    return (
      <div
        ref={rowRef}
        data-testid="query-definition"
        className="csdk-flex csdk-items-center csdk-relative csdk-w-full csdk-min-w-0"
        style={{
          ...QUERY_DEFINITION_TEXT_STYLE,
          color: themeSettings.chart.textColor,
          gap: QUERY_DEFINITION_ROW_GAP,
          height: QUERY_DEFINITION_ROW_HEIGHT[presentation.pillSize ?? 'default'],
          overflow: 'hidden',
        }}
      >
        {renderItems(fit?.visible ?? viewModel, 'row')}
        {fit && fit.hidden.length > 0 && (
          <span style={{ display: 'flex', flex: '0 0 auto' }}>
            <QueryOverflowIndicator
              hidden={fit.hidden}
              size={presentation.pillSize ?? 'default'}
              tooltipBoundaryElement={tooltipBoundaryElement}
            />
          </span>
        )}
        <div ref={measureRef} aria-hidden style={MEASURE_LAYER_STYLE}>
          {renderItems(viewModel, 'measure')}
          <span style={overflowCountStyle(presentation.pillSize ?? 'default')}>
            {`+${viewModel.filter((item) => item.type === 'pill').length}`}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="query-definition"
      className="csdk-flex csdk-flex-wrap csdk-items-center csdk-gap-1 csdk-max-w-[800px]"
      style={{
        ...QUERY_DEFINITION_TEXT_STYLE,
        color: themeSettings.chart.textColor,
        overflow: 'visible',
      }}
    >
      {renderItems(displayItems, 'wrap')}
      {showExpander && !expanded && (
        <button
          type="button"
          className="csdk-inline-flex csdk-h-6 csdk-shrink-0 csdk-cursor-pointer csdk-items-center csdk-rounded csdk-border-0 csdk-bg-transparent csdk-px-2 csdk-py-1 csdk-underline-offset-2 hover:csdk-underline"
          style={EXPANDER_BUTTON_COLOR_STYLE}
          onClick={() => setExpanded(true)}
        >
          {t('queryDefinition.showMorePills', { count: moreCount })}
        </button>
      )}
      {showExpander && expanded && (
        <button
          type="button"
          className="csdk-inline-flex csdk-h-6 csdk-shrink-0 csdk-cursor-pointer csdk-items-center csdk-rounded csdk-border-0 csdk-bg-transparent csdk-px-2 csdk-py-1 csdk-underline-offset-2 hover:csdk-underline"
          style={EXPANDER_BUTTON_COLOR_STYLE}
          onClick={() => setExpanded(false)}
        >
          {t('queryDefinition.showLess')}
        </button>
      )}
    </div>
  );
};
