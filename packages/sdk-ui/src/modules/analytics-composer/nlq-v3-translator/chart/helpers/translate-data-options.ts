/**
 * Translates dataOptions from JSON to CSDK format.
 * Delegates to dimension/measure translators for each axis.
 */
import type { Attribute, Measure } from '@sisense/sdk-data';

import type {
  StyledColumn,
  StyledMeasureColumn,
} from '@/domains/visualizations/core/chart-data-options/types.js';
import type { WidgetMetadata } from '@/domains/widgets/widget-metadata/types.js';
import type { ChartDataOptions } from '@/types.js';

import type { NlqTranslationError, NlqTranslationResult } from '../../../types.js';
import {
  toDataOptionItemsJSON,
  translateSingleAxisFromJSON,
  withAxisContext,
} from '../../shared/data-options/index.js';
import { fillsItsSlot } from '../../shared/data-options/value-shape.js';
import { dataOptionsPath } from '../../shared/utils/error-path.js';
import { findBestMatch, SUGGESTION_THRESHOLD } from '../../shared/utils/fuzzy-match.js';
import { collectTranslationErrors } from '../../shared/utils/translation-helpers.js';
import type {
  DataOptionsJSON,
  DimensionItemJSON,
  InternalDataSchemaContext,
  MeasureItemJSON,
} from '../../types.js';
import { isFunctionCall, isRecordStringUnknown } from '../../types.js';
import { isDimensionAxisIn } from './axis-type-detection.js';
import type { ChartTypeAxes } from './chart-type-schemas.js';
import { getChartTypeMetadata, validDataOptionsKeys } from './chart-type-schemas.js';
import {
  translateKpiComparisonFromJSON,
  translateKpiValueModeFromJSON,
} from './translate-kpi-data-options.js';

/**
 * Translates a single table column item (dimension or measure) to CSDK format.
 * Returns NlqTranslationResult for use with collectTranslationErrors.
 *
 * @param item - The table column JSON: a measure when it, or its `column`, is a function call,
 *   otherwise a dimension.
 * @param context - The data source and schema index the item is resolved against.
 * @returns The translated column, or the errors found.
 */
function translateTableColumnItem(
  item: DimensionItemJSON | MeasureItemJSON,
  context: InternalDataSchemaContext,
): NlqTranslationResult<(Attribute | Measure | StyledColumn | StyledMeasureColumn)[]> {
  let column: unknown = undefined;
  if (isRecordStringUnknown(item) && 'column' in item) {
    column = (item as Record<string, unknown>).column;
  }
  const isDim = !(isFunctionCall(item) || (column !== undefined && isFunctionCall(column)));
  const axisType = isDim ? 'dimension' : 'measure';
  const errors: NlqTranslationError[] = [];
  const translated = translateSingleAxisFromJSON('columns', [item], axisType, context, errors);
  if (translated !== null) {
    return { success: true, data: translated };
  }
  return { success: false, errors };
}

function translateTableColumnsAxis(
  items: (DimensionItemJSON | MeasureItemJSON)[],
  context: InternalDataSchemaContext,
  translationErrors: NlqTranslationError[],
  mapError: (e: NlqTranslationError) => NlqTranslationError,
): (Attribute | Measure | StyledColumn | StyledMeasureColumn)[] {
  const columnsResult: (Attribute | Measure | StyledColumn | StyledMeasureColumn)[] = [];
  for (const item of items) {
    const translated = collectTranslationErrors(
      () => translateTableColumnItem(item, context),
      translationErrors,
      mapError,
    );
    if (translated) {
      columnsResult.push(...translated);
    }
  }
  return columnsResult;
}

/**
 * Whether a LIST fills a key that holds one item: it holds exactly ONE ITEM. A bare item fills
 * such a key by being there, so only a list reaches this question.
 *
 * Softer than the composed data options JSON Schema for a `'single'` key, which gets the item
 * schema itself there and so takes a bare item and no list at all. It is softer here on purpose:
 * the chart JSON this translator is given describes such a key in two shapes, a bare item and a
 * one-item list, so a one-item list is live input today and rejecting it would break callers that
 * send it. For an `'optional-tuple'` key the schema asks for exactly this, a one-item list; there
 * it is the bare item and the empty list that part the two. `shapeErrorOf` lists every difference.
 *
 * @param items - The list sent for the key.
 * @returns Whether it fills a key that holds one item.
 */
const fillsAKeyThatHoldsOneItem = (items: readonly unknown[]): boolean => items.length === 1;

/**
 * Whether a value fills a key that holds a list: every list does, the EMPTY LIST included, for a
 * required key as much as for an optional one.
 *
 * Softer than the composed data options JSON Schema, which states the slot's `minItems` on such a
 * key and so rejects the empty list for a required one. It is softer here on purpose: callers
 * build such a chart JSON today — a column chart whose `category` is the empty list and whose
 * `value` holds one measure renders one bar per measure — so rejecting it would break them. The
 * missing-required check reads presence alone for the same reason, and the two statements agree.
 * `shapeErrorOf` lists every difference.
 *
 * @param value - The value sent for the key.
 * @returns Whether it fills a key that holds a list.
 */
const fillsAKeyThatHoldsAList = (value: unknown): boolean => Array.isArray(value);

/**
 * The shape error of one data options key: the value sent for it has a shape the key cannot hold.
 *
 * The shape comes from the key's slot, and `'single'` and `'optional-tuple'` answer alike — both
 * hold ONE ITEM:
 *
 * - a bare item or a one-item list fills such a key;
 * - an EMPTY LIST CLEARS it. A cleared optional key is no error and is absent from the result; a
 *   cleared required key is this check's one error for it, because the missing-required check
 *   reads presence by design and an empty list is present;
 * - a list of several items is an error: the key cannot hold them, and keeping the first alone
 *   would answer a different question than the one asked.
 *
 * A key that holds a list takes any list and rejects a value that is not one.
 *
 * Where this check and the composed data options JSON Schema (`schemaOf`, the `widget-schemas`
 * entry) part — every difference, each of them a value accepted here and rejected there:
 *
 * - a `'single'` key sent a ONE-ITEM LIST (`fillsAKeyThatHoldsOneItem`), or an EMPTY LIST that
 *   clears an optional one: the schema gives such a key the item schema itself, so it takes a bare
 *   item and no list at all;
 * - an `'optional-tuple'` key sent a BARE ITEM, or an EMPTY LIST that clears it: the schema gives
 *   such a key `{ type: 'array', items, minItems: 1, maxItems: 1 }`, so it takes the one-item list
 *   alone — the one shape of the three this check and the schema agree on for such a key;
 * - a REQUIRED key that holds a LIST sent the EMPTY LIST (`fillsAKeyThatHoldsAList`): a required
 *   list key is one whose slot declares `minItems` of at least one, and the schema states it.
 *
 * Cardinality is all this check reads, so a slot's `minItems` and `maxItems` go unread here as
 * well: an areamap `geo` sent two items still translates, where the schema's `maxItems: 1` rejects
 * it.
 *
 * Each is softer here on purpose, because callers send that shape today, and they are closed
 * together — by the one move that has callers take their key shapes from these same schemas —
 * never one without the other: closing one alone would leave the translator and the schema
 * disagreeing in a new place instead of the same ones.
 *
 * A key that fills no slot — a setting, a flag, the member colors — has no shape of its own and is
 * left alone, as is a key the chart type does not accept, which is reported by its own check.
 *
 * This asks only about the shape of the value. Whether a key fills the slot it comes from is a
 * different question, answered by `fillsItsSlot`.
 *
 * @param axisKey - The data options key.
 * @param value - The value sent for it, neither absent nor null.
 * @param metadata - The axes metadata of the chart type.
 * @param chartType - The chart type, for the message.
 * @returns The error message, or `undefined` when the key can hold the value.
 */
const shapeErrorOf = (
  axisKey: string,
  value: unknown,
  metadata: ChartTypeAxes,
  chartType: string | undefined,
): string | undefined => {
  const holdsOneItem =
    metadata.singleValueAxes.has(axisKey) || metadata.optionalTupleAxes.has(axisKey);
  if (holdsOneItem) {
    if (!Array.isArray(value) || fillsAKeyThatHoldsOneItem(value)) return undefined;
    if (value.length === 0) {
      return metadata.requiredAxes.includes(axisKey)
        ? `Axis '${axisKey}' of chart type '${chartType}' is required, but an empty list clears it.`
        : undefined;
    }
    return `Axis '${axisKey}' of chart type '${chartType}' holds one item, but a list of ${value.length} items was sent.`;
  }
  if (!metadata.arrayAxes.has(axisKey) || fillsAKeyThatHoldsAList(value)) return undefined;
  return `Axis '${axisKey}' of chart type '${chartType}' holds a list of items, but a single item was sent.`;
};

/**
 * Translates dataOptions from JSON to CSDK format.
 * Delegates to dimension/measure translators for each axis.
 * Collects errors via collectTranslationErrors; never throws.
 *
 * Which keys a chart type accepts, which it requires, which hold one value, which are optional
 * lists, which hold dimensions or measures and which of them a cross-slot rule asks for is
 * projected from `widgetMetadata`, the view the caller validates against; this function resolves
 * no metadata of its own and names no chart type.
 *
 * @param dataOptionsJSON - The `dataOptions` of the chart JSON.
 * @param context - The data source, schema index and chart type of the translation.
 * @param widgetMetadata - The widget metadata to validate against.
 * @param translationErrors - Collects the errors found while translating.
 * @returns The translated data options, or null when an error was collected.
 */
export function translateDataOptionsFromJSON(
  dataOptionsJSON: DataOptionsJSON | undefined,
  context: InternalDataSchemaContext,
  widgetMetadata: readonly WidgetMetadata[],
  translationErrors: NlqTranslationError[],
): ChartDataOptions | null {
  if (!dataOptionsJSON || !isRecordStringUnknown(dataOptionsJSON)) {
    translationErrors.push({
      path: dataOptionsPath(-1),
      input: dataOptionsJSON,
      message: 'dataOptions is required',
    });
    return null;
  }

  const result: Record<string, unknown> = {};
  const { chartType } = context;
  const errorsBefore = translationErrors.length;
  const dataOptionsRecord = dataOptionsJSON;

  // Phase 2: Validate axis keys (typos like categry -> category)
  const validKeys = validDataOptionsKeys(widgetMetadata);
  const dataOptionsKeys = Object.keys(dataOptionsJSON);
  const typoKeyToSuggested = new Map<string, string>();
  for (const axisKey of dataOptionsKeys) {
    if (!validKeys.has(axisKey)) {
      const match = findBestMatch(axisKey, [...validKeys], (k) => k);
      const suggestion =
        match && match.distance <= SUGGESTION_THRESHOLD ? ` Did you mean '${match.best}'?` : '';
      if (match && match.distance <= SUGGESTION_THRESHOLD) {
        typoKeyToSuggested.set(axisKey, match.best);
      }
      translationErrors.push({
        path: dataOptionsPath(axisKey),
        input: dataOptionsRecord[axisKey],
        message: `Unknown dataOptions key '${axisKey}'.${suggestion}`,
      });
    }
  }

  // Phase 3: Per-chart-type validation (invalid axis for chart type, missing required axes)
  const metadata = chartType ? getChartTypeMetadata(chartType, widgetMetadata) : undefined;
  if (metadata) {
    for (const axisKey of dataOptionsKeys) {
      if (!metadata.validAxes.has(axisKey) && validKeys.has(axisKey)) {
        const match = findBestMatch(axisKey, [...metadata.validAxes], (k) => k);
        const suggestion =
          match && match.distance <= SUGGESTION_THRESHOLD ? ` Did you mean '${match.best}'?` : '';
        const validList = [...metadata.validAxes].join(', ');
        translationErrors.push({
          path: dataOptionsPath(axisKey),
          input: dataOptionsRecord[axisKey],
          message: `Axis '${axisKey}' is not valid for chart type '${chartType}'. Valid axes: ${validList}.${suggestion}`,
        });
      }
    }
    for (const required of metadata.requiredAxes) {
      const hasTypoThatMeantRequired = [...typoKeyToSuggested.values()].includes(required);
      if (hasTypoThatMeantRequired) {
        continue;
      }
      // A required key is missing when it is absent or null — presence alone answers it. A key
      // sent as an empty list is present, so it is accepted here, as it always has been, and the
      // shape check below accepts it too for a key that holds a list, required or not: callers
      // build such a chart JSON today. A required key that holds ONE ITEM is the one case the
      // shape check reports instead, since an empty list clears such a key.
      if (!(required in dataOptionsRecord) || dataOptionsRecord[required] == null) {
        translationErrors.push({
          path: dataOptionsPath(required),
          input: null,
          message: `Chart type '${chartType}' requires '${metadata.requiredAxes.join(
            "' and '",
          )}'. Missing: ${required}.`,
        });
      }
    }
    // The shape of each key's value, read from its slot and reported with the other per-key
    // errors, before any value is translated: a key that holds one item sent a list of several or,
    // when it is required, an empty list that clears it; a key that holds a list sent a bare item.
    // A key whose value is absent or null is left to the missing-required check above, so no key
    // is reported twice.
    const shapeErrors: NlqTranslationError[] = dataOptionsKeys.flatMap((axisKey) => {
      const value = dataOptionsRecord[axisKey];
      if (value == null) return [];
      const message = shapeErrorOf(axisKey, value, metadata, chartType);
      return message === undefined
        ? []
        : [{ path: dataOptionsPath(axisKey), input: value, message }];
    });
    translationErrors.push(...shapeErrors);

    // The cross-slot rules of the chart type: each asks for at least one of the keys it names.
    // They come from the metadata, so no chart type is named here.
    for (const anyOf of metadata.anyOfAxes) {
      const hasAny = anyOf.some((axisKey) => fillsItsSlot(dataOptionsRecord, axisKey));
      if (!hasAny) {
        translationErrors.push({
          path: dataOptionsPath(-1),
          input: dataOptionsJSON,
          message: `Chart type '${chartType}' requires at least one of: ${anyOf.join(', ')}.`,
        });
      }
    }
  }

  // If Phase 2 or 3 added errors, return null early (don't process invalid structure)
  if (translationErrors.length > errorsBefore) {
    return null;
  }

  type AxisValue = DimensionItemJSON | DimensionItemJSON[] | MeasureItemJSON | MeasureItemJSON[];
  const entries = Object.entries(dataOptionsJSON) as [string, AxisValue][];
  for (const [axisKey, axisValue] of entries) {
    // A declared setting is plain data (a mode, a flag), not data items, so it passes through as
    // it stands — a falsy value such as `outliersEnabled: false` included. `valueMode` and
    // `comparison` are settings with validation of their own, below.
    if (metadata?.settingAxes.has(axisKey) && axisKey !== 'valueMode' && axisKey !== 'comparison') {
      result[axisKey] = axisValue;
      continue;
    }

    if (!axisValue) continue;

    // Skip seriesToColorMap - it's not translated, just passed through
    if (axisKey === 'seriesToColorMap') {
      result[axisKey] = axisValue;
      continue;
    }

    if (axisKey === 'valueMode') {
      const valueModeResult = translateKpiValueModeFromJSON(axisValue);
      if (valueModeResult.success) {
        result[axisKey] = valueModeResult.data;
      } else {
        translationErrors.push(...valueModeResult.errors);
      }
      continue;
    }

    if (axisKey === 'comparison') {
      const comparison = translateKpiComparisonFromJSON(axisValue, context, translationErrors);
      if (comparison) {
        result[axisKey] = comparison;
      }
      continue;
    }

    if (axisKey === 'columns') {
      result[axisKey] = translateTableColumnsAxis(
        toDataOptionItemsJSON(axisValue),
        context,
        translationErrors,
        withAxisContext('columns'),
      );
      continue;
    }

    // Determine if axis contains dimensions or measures
    const axisType = isDimensionAxisIn(axisKey, axisValue, chartType, widgetMetadata)
      ? 'dimension'
      : 'measure';

    const translated = translateSingleAxisFromJSON(
      axisKey,
      axisValue,
      axisType,
      context,
      translationErrors,
    );
    if (translated !== null) {
      // A slot with `cardinality: 'single'` holds one item, not a list, whatever the JSON sends.
      // An `'optional-tuple'` slot holds a one-item tuple — never an empty list: its data options
      // key is an optional tuple (areamap `color?: [Measure]`, read as `color[0]`), which admits
      // no empty array. Both follow the slot and not the shape of the JSON value.
      const isSingleValue = metadata?.singleValueAxes.has(axisKey) ?? false;
      const isOptionalTuple = metadata?.optionalTupleAxes.has(axisKey) ?? false;
      const holdsOneItem = isSingleValue || isOptionalTuple;
      // An empty list CLEARS a key that holds one item, and a cleared key is ABSENT from the
      // result rather than present with the value `undefined`: a declared key holding nothing is
      // a shape the data options types do not describe. A cleared REQUIRED key never reaches
      // here — the shape check reports it.
      if (holdsOneItem && translated.length === 0) continue;
      if (holdsOneItem) {
        result[axisKey] = isSingleValue ? translated[0] : translated;
      } else {
        result[axisKey] = Array.isArray(axisValue) ? translated : translated[0];
      }
    }
  }

  if (translationErrors.length > errorsBefore) {
    return null;
  }

  // An optional list key the JSON leaves out means an empty list: the public data options types
  // require some of them (`CartesianChartDataOptions.breakBy`) even while they are empty.
  metadata?.emptyListAxes.forEach((axisKey) => {
    if (!(axisKey in result)) {
      result[axisKey] = [];
    }
  });

  // Object shape is produced by axis translators and matches ChartDataOptions.
  return result;
}
