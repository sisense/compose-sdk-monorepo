import { kpiComparisonTypeOfSubtype } from './kpi-subtypes.js';
import { extractBoxplotBoxType } from './translate-widget-data-options.js';
import type { WidgetDto, WidgetStyle } from './types.js';
import { isPivotTableFusionWidget } from './utils.js';

/**
 * The declared settings of a widget type (the `settings` schema of its data panel), keyed like
 * that schema. A setting that is not saved is left out.
 */
export type WidgetSettings = Readonly<Record<string, unknown>>;

/**
 * Drops the keys whose value is `undefined`.
 *
 * @param settings - The settings read so far.
 * @returns The settings without `undefined` values.
 */
const withoutUndefined = (settings: Record<string, unknown>): WidgetSettings =>
  Object.fromEntries(Object.entries(settings).filter(([, value]) => value !== undefined));

/**
 * The kpi settings: `comparison.type` from the widget subtype (through the subtype ↔ comparison
 * type table that the data options translation also reads) and `valueMode` from the style.
 *
 * @param subtype - The widget subtype.
 * @param style - The widget style.
 * @returns The kpi settings the widget saves.
 */
const extractKpiSettings = (subtype: string | undefined, style: WidgetStyle): WidgetSettings => {
  const comparisonType = kpiComparisonTypeOfSubtype(subtype);
  return withoutUndefined({
    valueMode: 'valueMode' in style ? style.valueMode : undefined,
    comparison: comparisonType && { type: comparisonType },
  });
};

/**
 * The boxplot settings: `boxType` and `outliersEnabled`, from the style.
 *
 * @param style - The widget style.
 * @returns The boxplot settings the widget saves.
 */
const extractBoxplotSettings = (style: WidgetStyle): WidgetSettings =>
  withoutUndefined({
    boxType: 'whisker' in style ? extractBoxplotBoxType(style) : undefined,
    outliersEnabled: 'outliers' in style ? style.outliers.enabled : undefined,
  });

/**
 * The pivot settings: `grandTotals.rows` and `grandTotals.columns`, from the style.
 *
 * @param style - The widget style.
 * @returns The pivot settings the widget saves.
 */
const extractPivotSettings = (style: WidgetStyle): WidgetSettings => {
  const grandTotals = withoutUndefined({
    rows: 'rowsGrandTotal' in style ? style.rowsGrandTotal : undefined,
    columns: 'columnsGrandTotal' in style ? style.columnsGrandTotal : undefined,
  });
  return Object.keys(grandTotals).length > 0 ? { grandTotals } : {};
};

/**
 * Reads a widget's declared settings from where the widget saves each of them, not from its data
 * options: a kpi whose comparison type is chosen but whose comparison measure is not set yet has
 * no `comparison` data option, but its `comparison.type` setting is set. A condition on a mode
 * (`settings.*`) reads these.
 *
 * Pure. Widget types without declared settings, plugins included, give an empty object.
 *
 * @param widget - The widget: its type, subtype and style.
 * @returns The declared settings that the widget saves.
 */
export const extractWidgetSettings = (
  widget: Pick<WidgetDto, 'type' | 'subtype' | 'style'>,
): WidgetSettings => {
  const { style } = widget;
  if (widget.type === 'kpi') {
    return extractKpiSettings(widget.subtype, style);
  }
  if (widget.type === 'chart/boxplot') {
    return extractBoxplotSettings(style);
  }
  if (isPivotTableFusionWidget(widget.type)) {
    return extractPivotSettings(style);
  }
  return {};
};
