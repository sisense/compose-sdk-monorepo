import { type FunctionComponent, useCallback, useEffect, useRef, useState } from 'react';

import { useTrackWidgetInit } from '@/domains/widgets/hooks/use-track-widget-init';
import { useWidgetContextGate } from '@/domains/widgets/hooks/use-widget-context-gate';
import { getWidgetEntityId } from '@/domains/widgets/hooks/widget-entity-id';
import {
  getFilterWidgetName,
  getWidgetTitle,
} from '@/domains/widgets/hooks/widget-tracking-adapters';
import { WidgetContainer } from '@/domains/widgets/shared/widget-container/widget-container.js';
import { useWidgetHeaderMenu } from '@/domains/widgets/shared/widget-header/features/use-widget-header-menu';
import { useWidgetHeaderTitle } from '@/domains/widgets/shared/widget-header/features/use-widget-header-title';
import { getWidgetOverheadHeight } from '@/domains/widgets/shared/widget-style-utils';
import { abilitiesOfAnyKey } from '@/domains/widgets/widget-identity';
import { ThemeProvider, useThemeContext } from '@/infra/contexts/theme-provider';
import { asSisenseComponent } from '@/infra/decorators/component-decorators/as-sisense-component';
import { useElementHeight } from '@/shared/hooks/use-element-height';

import { isChipsControl } from './chips-control';
import { isMultiDimensionFilterWidget } from './filter-widget-dimensions';
import { FilterWidgetDropdown } from './filter-widget-dropdown';
import { FilterWidgetLoadingIndicator } from './filter-widget-loading-indicator';
import { FilterWidgetRow } from './filter-widget-row';
import type { FilterWidgetProps } from './types';

/** The widget body's height when the control fits on one line — the floor of auto height, as in Fusion. */
const AUTO_HEIGHT_MIN_BODY = 64;

/**
 * Widget component that renders as a compact searchable dropdown and drives
 * a dashboard-level filter for the configured dimension.
 *
 * When placed inside a Dashboard component, the `filter` and `onChange`
 * props are injected automatically. For standalone use, pass them explicitly.
 *
 * Filter values are NOT affected by other dashboard filters — the member list
 * always shows all available values for the dimension.
 * @example
 * ```tsx
 * const [filter, setFilter] = useState<Filter | null>(null);
 *
 * return (
 *   <FilterWidget
 *     attribute={DM.Commerce.Country}
 *     filter={filter}
 *     onChange={(event) => {
 *       if (event.type === 'filter/changed') {
 *         setFilter(event.payload.filter);
 *       }
 *     }}
 *   />
 * );
 * ```
 * @param props - Filter widget props.
 * @returns Filter widget component.
 * @group Filter Widgets
 * @alpha
 */
export const FilterWidget: FunctionComponent<FilterWidgetProps> = asSisenseComponent({
  componentName: 'FilterWidget',
  // Shows its own skeleton inside its container instead of the decorator's loading overlay.
  shouldSkipSisenseContextWaiting: true,
})((props) => {
  const { isContextReady } = useWidgetContextGate();
  const {
    attribute,
    dataSource,
    title,
    styleOptions,
    config,
    containerless = false,
    filter = null,
    onChange,
    parentFilters,
    dimensionFilters,
    isMultiselect,
    filterType,
    onReady,
    excludedDateLevels,
    emptyState,
    onSetup,
    timeFrames,
    showAsChips,
    onContentHeightChange,
    onValuesCountChange,
    onFitHeightChange,
    rankBy,
    dimensions,
  } = props;
  /* Several dimensions, each its own filter, in a row. */
  const isMultiDimension = isMultiDimensionFilterWidget(props);

  /* Split once: the control's own styling goes to the control, and the rest — the widget
     chrome — to the container, which has no use for `control`. */
  const {
    control: controlStyleOptions,
    isAutoHeight: isAutoHeightOption,
    ...containerStyleOptions
  } = styleOptions ?? {};

  /* Auto height applies to the filter types whose control can outgrow the widget — the controls
     drawn as chips (`isChipsControl`: the Time Frame shown as chips on a date attribute, value
     chips on any other), whose rows wrap or stack; every other filter widget keeps its configured
     or inherited height, whatever `styleOptions.isAutoHeight` says. With its own container the
     widget sizes itself to the control, as an auto-height narrative does; a host that draws the
     chrome (`containerless`) sizes it from `onContentHeightChange`. Never below the body a
     one-line control gets, so it keeps its height while the chips fit. */
  const isChips = !isMultiDimension && isChipsControl({ attribute, filterType, showAsChips });
  /* A row of several dimensions wraps onto more lines as chips do, so it can size itself too
     — the host's editor preview grows with it. */
  const isAutoHeight =
    !containerless &&
    abilitiesOfAnyKey('filter').layout.autoHeight &&
    (isChips || isMultiDimension) &&
    !!isAutoHeightOption;
  const [naturalHeight, setNaturalHeight] = useState<number>();
  const { ref: outerRef, height: outerHeight } = useElementHeight<HTMLDivElement>();
  const { ref: contentAreaRef, height: contentAreaHeight } = useElementHeight<HTMLDivElement>();
  const handleContentHeightChange = useCallback(
    (height: number) => {
      setNaturalHeight(Math.max(height, AUTO_HEIGHT_MIN_BODY));
      onContentHeightChange?.(height);
    },
    [onContentHeightChange],
  );

  /* The whole widget's height its filters need, for a dashboard that fits it once (`fitHeight`): the
     control's height, never below the one-line body, plus what the container adds around it —
     read at report time, as the container may have re-measured since the last render. */
  const overheadRef = useRef(0);
  const handleFitContentHeight = useCallback(
    (height: number) => {
      onContentHeightChange?.(height);
      onFitHeightChange?.(Math.max(height, AUTO_HEIGHT_MIN_BODY) + overheadRef.current);
    },
    [onContentHeightChange, onFitHeightChange],
  );
  /* Fitted once after the host's editor applied the widget — for every filter type, not chips
     alone: a row of filters wraps onto more lines as much as chips do. */
  const reportsFitHeight = !isAutoHeight && !containerless && !!onFitHeightChange;
  const contentHeightHandler = isAutoHeight
    ? handleContentHeightChange
    : reportsFitHeight
    ? handleFitContentHeight
    : onContentHeightChange;

  /* A filter widget's chrome is the theme's filter panel colour, so it reads as the filters it
     belongs with rather than as an ordinary widget. Defaulted here rather than in
     WidgetContainer, whose `unset` is the right default for every other widget type. */
  const { themeSettings } = useThemeContext();
  const filterPanelBackground = themeSettings.filter.panel.backgroundColor;

  /* A multi-dimension widget's title is only the one the user set — none is taken from a
     dimension's name. */
  const headerConfigWithTitle = useWidgetHeaderTitle(config?.header, {
    title: isMultiDimension ? title || '' : title || attribute.name,
    styleOptions: styleOptions?.header,
    onChange,
  });

  const fullHeaderConfig = useWidgetHeaderMenu(headerConfigWithTitle);

  useTrackWidgetInit({
    widgetType: 'filter',
    widgetName: getFilterWidgetName(),
    widgetTitle: getWidgetTitle(props),
    entityId: getWidgetEntityId(props, 'filter', getFilterWidgetName()),
  });

  // Persist the attribute name as the widget title when the user has not set one,
  // so the auto-title is saved (via the same title/changed channel as a manual
  // rename) instead of only being displayed as a fallback. Emitted once per
  // DIMENSION, and re-emitted only if the dimension changes while the title is still
  // unset — picking a different field renames an unnamed widget, but choosing a
  // different date level on a widget that already has its name does not. The level is
  // part of the attribute's name (`Years in Date`), so keying this on the name renamed
  // the widget, and its linked filter tile with it, on every granularity change.
  const defaultedTitleForDimensionRef = useRef<string | null>(null);
  useEffect(() => {
    if (
      !isMultiDimension &&
      !title &&
      attribute.expression &&
      attribute.name &&
      onChange &&
      defaultedTitleForDimensionRef.current !== attribute.expression
    ) {
      defaultedTitleForDimensionRef.current = attribute.expression;
      onChange({ type: 'title/changed', payload: { title: attribute.name } });
    }
  }, [isMultiDimension, title, attribute.name, attribute.expression, onChange]);

  const dropdown = !isContextReady ? (
    <FilterWidgetLoadingIndicator controlStyleOptions={controlStyleOptions} />
  ) : isMultiDimension && dimensions ? (
    <FilterWidgetRow
      dimensions={dimensions}
      dataSource={dataSource}
      parentFilters={parentFilters}
      dimensionFilters={dimensionFilters}
      controlStyleOptions={controlStyleOptions}
      onFilterUpdate={(index, newFilter) =>
        onChange?.({ type: 'filter/changed', payload: { filter: newFilter, index } })
      }
      onDateLevelChange={(index, newAttribute) =>
        onChange?.({ type: 'dateLevel/changed', payload: { attribute: newAttribute, index } })
      }
      onContentHeightChange={contentHeightHandler}
      onValuesCountChange={onValuesCountChange}
      onReady={onReady}
    />
  ) : (
    <FilterWidgetDropdown
      attribute={attribute}
      dataSource={dataSource}
      filter={filter}
      filterType={filterType}
      onFilterUpdate={(newFilter) =>
        onChange?.({ type: 'filter/changed', payload: { filter: newFilter } })
      }
      parentFilters={parentFilters}
      dimensionFilters={dimensionFilters}
      isMultiselect={isMultiselect}
      onDateLevelChange={(newAttribute) =>
        onChange?.({ type: 'dateLevel/changed', payload: { attribute: newAttribute } })
      }
      onReady={onReady}
      excludedDateLevels={excludedDateLevels}
      controlStyleOptions={controlStyleOptions}
      emptyState={emptyState}
      onSetup={onSetup}
      timeFrames={timeFrames}
      showAsChips={showAsChips}
      onContentHeightChange={contentHeightHandler}
      onValuesCountChange={onValuesCountChange}
      rankBy={rankBy}
    />
  );

  // What the container adds around the control (header, borders, space around), measured from the
  // rendered container; estimated from the style until it has rendered once.
  const overhead =
    outerHeight > 0 && contentAreaHeight > 0
      ? outerHeight - contentAreaHeight
      : getWidgetOverheadHeight({
          styleOptions: containerStyleOptions,
          themeSettings,
          hasHeader: !containerStyleOptions.header?.hidden,
        });
  useEffect(() => {
    overheadRef.current = overhead;
  }, [overhead]);

  // In host-embedded contexts (non-CSDK dashboard, widget editor), the host provides
  // the widget chrome. Skip WidgetContainer to avoid height-collapse and double chrome.
  if (containerless) return dropdown;

  const container = (
    <WidgetContainer
      styleOptions={{
        ...containerStyleOptions,
        // `??`, so a background chosen in Widget Style still wins over the theme's.
        backgroundColor: containerStyleOptions.backgroundColor ?? filterPanelBackground,
        header: {
          ...containerStyleOptions.header,
          backgroundColor: containerStyleOptions.header?.backgroundColor ?? filterPanelBackground,
        },
      }}
      headerConfig={fullHeaderConfig}
    >
      {/* WidgetContainer republishes its own background as `chart.backgroundColor` for its
          content, which is right for a chart — the plot sits on the card. A filter control is
          not: its background is the Filter Style `Background` token, whose default is the
          widget background role. Restore that here so painting the chrome with the filter
          panel colour does not drag the control's default along with it. */}
      <ThemeProvider theme={{ chart: { backgroundColor: themeSettings.chart.backgroundColor } }}>
        <div ref={contentAreaRef} style={{ height: '100%' }}>
          {dropdown}
        </div>
      </ThemeProvider>
    </WidgetContainer>
  );

  /* The same tree with auto height on or off — only the wrapper's height changes — so switching
     to chips does not remount the control and refetch its data. */
  return (
    <div
      ref={outerRef}
      style={
        isAutoHeight && naturalHeight !== undefined
          ? { height: naturalHeight + overhead }
          : { height: '100%' }
      }
    >
      {container}
    </div>
  );
});
