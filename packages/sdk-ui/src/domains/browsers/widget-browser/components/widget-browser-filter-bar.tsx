import { useTranslation } from 'react-i18next';

import { type BrowserFilterOption, BrowserFilterSelect } from '../../browser/browser-filter-select';
import { useBrowserTheme } from '../../browser/hooks/use-browser-theme';
import type { WidgetBrowserFilterValues } from '../filters/extract-widget-browser-filter-values';
import {
  dropIrrelevantWidgetBrowserChartTypes,
  isWidgetBrowserChartTypeRelevant,
  WIDGET_BROWSER_FILTER_KEYS,
  type WidgetBrowserFilterCriteria,
  type WidgetBrowserFilterKey,
} from '../filters/widget-browser-filter-criteria';
import { getChartTypeLabel, getWidgetTypeLabel } from '../filters/widget-browser-type-labels';
import type { WidgetBrowserFilterOptions } from '../types';

type WidgetBrowserFilterBarProps = {
  /** The values each filter offers. */
  readonly values: WidgetBrowserFilterValues;
  /** The values of every widget, offered or not: they name a pick no offered widget has. */
  readonly knownValues?: WidgetBrowserFilterValues;
  /** The values picked in each filter. */
  readonly criteria: WidgetBrowserFilterCriteria;
  readonly onCriteriaChange: (criteria: WidgetBrowserFilterCriteria) => void;
  /** How the host set the filters up. */
  readonly filterOptions?: WidgetBrowserFilterOptions;
};

/**
 * @param offered - The values a filter offers.
 * @param picked - The values picked in it.
 * @param toLabel - What a value reads as.
 * @returns The offered values, then any picked value no widget has (a host's starting value),
 *   so that every pick can be seen and taken off in the list.
 */
const withPickedValues = (
  offered: readonly BrowserFilterOption<string>[],
  picked: readonly string[],
  toLabel: (value: string) => string,
): readonly BrowserFilterOption<string>[] => {
  const missing = picked.filter((value) => !offered.some((option) => option.value === value));
  return missing.length > 0
    ? [...offered, ...missing.map((value) => ({ value, label: toLabel(value) }))]
    : offered;
};

/**
 * The widget browser's filters: Data source, Dashboard, Widget type, Chart type and Author, each a
 * pick of several values. A filter the host hid, or one with no value to offer, is not shown; Chart
 * type shows only while the widget types picked include charts.
 *
 * @param props - The values offered and picked, a change handler and the host's set-up.
 * @returns The filters, as items of the browser's toolbar.
 */
export const WidgetBrowserFilterBar = (props: WidgetBrowserFilterBarProps) => {
  const { values, knownValues, criteria, onCriteriaChange, filterOptions } = props;
  const { t } = useTranslation();
  const theme = useBrowserTheme();

  const isChartTypeRelevant = isWidgetBrowserChartTypeRelevant(criteria);

  const handleChange = (key: WidgetBrowserFilterKey, picked: string[]) => {
    const next: WidgetBrowserFilterCriteria = { ...criteria, [key]: picked };
    onCriteriaChange(
      key === 'widgetType' ? dropIrrelevantWidgetBrowserChartTypes(next, filterOptions) : next,
    );
  };

  return (
    <>
      {WIDGET_BROWSER_FILTER_KEYS.map((key) => {
        const option = filterOptions?.[key];
        const picked: readonly string[] = criteria[key];
        const offered = withPickedValues(values[key], picked, (value) => {
          const known = knownValues?.[key].find((option) => option.value === value);
          if (known) return known.label;
          if (key === 'widgetType') return getWidgetTypeLabel(t, value);
          if (key === 'chartType') return getChartTypeLabel(t, value);
          return value;
        });
        if (option?.hidden || offered.length === 0) return null;
        if (key === 'chartType' && !isChartTypeRelevant) return null;
        return (
          <BrowserFilterSelect
            key={key}
            label={t(`browser.widgetBrowser.filters.${key}`)}
            options={offered}
            values={picked}
            isDisabled={option?.disabled}
            onChange={(next) => handleChange(key, next)}
            theme={theme}
          />
        );
      })}
    </>
  );
};
