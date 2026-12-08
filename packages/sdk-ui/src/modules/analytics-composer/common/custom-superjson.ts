import type { Attribute, Dimension, JSONObject, MeasureContext } from '@sisense/sdk-data';
import {
  CascadingFilter,
  CustomFilter,
  DateMeasureMembersFilter,
  DateMeasureRelativeFilter,
  DateRangeFilter,
  DimensionalAttribute,
  DimensionalBaseMeasure,
  DimensionalCalculatedAttribute,
  DimensionalCalculatedLevelAttribute,
  DimensionalCalculatedMeasure,
  DimensionalDateDimension,
  DimensionalDimension,
  DimensionalLevelAttribute,
  DimensionalMeasureTemplate,
  EmptyFilter,
  ExcludeFilter,
  isCascadingFilter,
  isCustomFilter,
  isDateMeasureMembersFilter,
  isDateMeasureRelativeFilter,
  isDateRangeFilter,
  isDimensionalAttribute,
  isDimensionalBaseMeasure,
  isDimensionalCalculatedAttribute,
  isDimensionalCalculatedLevelAttribute,
  isDimensionalCalculatedMeasure,
  isDimensionalDateDimension,
  isDimensionalDimension,
  isDimensionalLevelAttribute,
  isDimensionalMeasureTemplate,
  isEmptyFilter,
  isExcludeFilter,
  isJaqlElement,
  isLogicalAttributeFilter,
  isMeasureFilter,
  isMeasureRankingFilter,
  isMembersFilter,
  isNumericFilter,
  isRankingFilter,
  isRelativeDateFilter,
  isTextFilter,
  JaqlElement,
  LogicalAttributeFilter,
  MeasureFilter,
  MeasureRankingFilter,
  MembersFilter,
  NumericFilter,
  RankingFilter,
  RelativeDateFilter,
  Sort,
  TextFilter,
} from '@sisense/sdk-data';
import type { SuperJSONResult } from 'superjson';
import SuperJSON from 'superjson';

// Centralized place to deserialize dimensional elements and register serialize/deserialize methods to SuperJSON.
//
// Every concrete class in @sisense/sdk-data that sets its own `__serializable` needs three things here:
// a `deserialize*` function, a case in the dispatcher for its family (deserializeAttribute,
// deserializeDimension, deserializeMeasure or deserializeFilter), and a `registerCustom` call.
// Formula contexts reuse those dispatchers, so they need no separate entry.
// Without the registration, an instance passes through as a plain object, and the next serialize
// after a JSON round trip calls `.serialize()` on that plain object and throws.
// The coverage test in custom-superjson.test.ts fails when a class is missing.

interface SerializedObject extends JSONObject {
  __serializable: string;
}

/**
 * Narrows an `is*` guard to live CSDK instances. The guards match on `__serializable`, which
 * serialized JSON (or a plain copy of an instance) carries too; without `serialize()` such a
 * value must pass through as plain JSON instead of being serialized as an element.
 *
 * @param guard - Guard that matches an element by its `__serializable` tag.
 * @returns Guard that also requires a `serialize()` method.
 */
const isInstanceOf =
  <V, T extends V>(guard: (v: V) => v is T) =>
  (v: V): v is T =>
    typeof (v as { serialize?: unknown } | null)?.serialize === 'function' && guard(v);

const normalizeSort = (v: Sort | undefined) => (v === undefined ? Sort.None : v);

/** Reads display label from serialized element JSON (pre-MR blobs may omit `title`). */
const resolveSerializedTitle = (v: { name?: string; title?: string }) => v.title ?? v.name ?? '';

const deserializeJaqlElement = (v: any) => new JaqlElement(v.metadataItem, v.type);

const deserializeDimensionalAttribute = (v: any) =>
  new DimensionalAttribute(
    v.name,
    v.expression,
    v.type,
    v.description,
    normalizeSort(v.sort),
    v.dataSource,
    v.composeCode,
    v.panel,
    v.indexed,
    v.merged,
    resolveSerializedTitle(v),
  );

const deserializeDimensionalLevelAttribute = (v: any) =>
  new DimensionalLevelAttribute(
    v.name,
    v.expression,
    v.granularity,
    v.format,
    v.description,
    normalizeSort(v.sort),
    v.dataSource,
    v.composeCode,
    v.panel,
    v.indexed,
    v.merged,
    resolveSerializedTitle(v),
  );

const deserializeDimensionalCalculatedAttribute = (v: any) =>
  new DimensionalCalculatedAttribute(
    v.name,
    v.expression,
    deserializeContext(v.context),
    v.description,
    normalizeSort(v.sort),
    v.dataSource,
    v.composeCode,
    v.panel,
    v.indexed,
    v.merged,
    resolveSerializedTitle(v),
    v.datatype,
  );

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- serialized JSON, like its siblings
const deserializeDimensionalCalculatedLevelAttribute = (v: any) =>
  new DimensionalCalculatedLevelAttribute(
    v.name,
    v.expression,
    deserializeContext(v.context),
    v.granularity,
    v.format,
    v.description,
    normalizeSort(v.sort),
    v.dataSource,
    v.composeCode,
    v.panel,
    v.indexed,
    v.merged,
    resolveSerializedTitle(v),
    v.datatype,
  );

const deserializeAttribute = (v: any): Attribute => {
  const className = (v as SerializedObject).__serializable;
  switch (className) {
    case 'DimensionalAttribute':
      return deserializeDimensionalAttribute(v);
    case 'DimensionalLevelAttribute':
      return deserializeDimensionalLevelAttribute(v);
    case 'DimensionalCalculatedAttribute':
      return deserializeDimensionalCalculatedAttribute(v);
    case 'DimensionalCalculatedLevelAttribute':
      return deserializeDimensionalCalculatedLevelAttribute(v);
    // A dimension is also an attribute, so a filter or measure may hold one.
    case 'DimensionalDimension':
    case 'DimensionalDateDimension':
      return deserializeDimension(v);
    default:
      return v;
  }
};

const deserializeDimensionalDimension = (v: any) =>
  new DimensionalDimension(
    v.name,
    v.expression,
    v.attributes.map(deserializeAttribute),
    v.dimensions.map(deserializeDimension),
    v.type,
    v.description,
    normalizeSort(v.sort),
    v.dataSource,
    v.composeCode,
    v.defaultAttribute ? deserializeAttribute(v.defaultAttribute) : undefined,
    resolveSerializedTitle(v),
  );

const deserializeDimensionalDateDimension = (v: any) =>
  new DimensionalDateDimension(
    v.name,
    v.expression,
    v.description,
    normalizeSort(v.sort),
    v.dataSource,
    v.composeCode,
    v.indexed,
    v.merged,
    resolveSerializedTitle(v),
  );

function deserializeDimension(v: any): Dimension {
  const className = (v as SerializedObject).__serializable;
  switch (className) {
    case 'DimensionalDimension':
      return deserializeDimensionalDimension(v);
    case 'DimensionalDateDimension':
      return deserializeDimensionalDateDimension(v);
    default:
      return v;
  }
}

const deserializeDimensionalBaseMeasure = (v: any) =>
  new DimensionalBaseMeasure(
    v.name,
    deserializeAttribute(v.attribute),
    v.aggregation,
    v.format,
    v.description,
    normalizeSort(v.sort),
    v.dataSource,
    v.composeCode,
    resolveSerializedTitle(v),
  );

/* Rebuilds the context of a calculated measure or calculated attribute. `serialize()` writes each
   context entry as plain JSON, so every entry that names a class is revived through the same
   family dispatchers as everywhere else. A dispatcher returns what it does not recognize unchanged,
   so the first one that returns something else has revived the entry. */
function deserializeContextEntry(value: unknown) {
  if (!value || typeof value !== 'object' || !('__serializable' in value)) {
    return value;
  }
  if ((value as SerializedObject).__serializable === 'JaqlElement') {
    return deserializeJaqlElement(value);
  }
  for (const revive of [
    deserializeAttribute,
    deserializeDimension,
    deserializeMeasure,
    deserializeFilter,
  ]) {
    const revived = revive(value);
    if (revived !== value) {
      return revived;
    }
  }
  return value;
}

function deserializeContext(context: Record<string, unknown> = {}): MeasureContext {
  return Object.fromEntries(
    Object.entries(context).map(([key, value]) => [key, deserializeContextEntry(value)]),
  );
}

const deserializeDimensionalCalculatedMeasure = (v: any) =>
  new DimensionalCalculatedMeasure(
    v.name,
    v.expression,
    deserializeContext(v.context),
    v.format,
    v.description,
    normalizeSort(v.sort),
    v.dataSource,
    v.composeCode,
    resolveSerializedTitle(v),
    v.datatype,
  );

const deserializeDimensionalMeasureTemplate = (v: any) =>
  new DimensionalMeasureTemplate(
    v.name,
    deserializeAttribute(v.attribute),
    v.format,
    v.description,
    normalizeSort(v.sort),
    v.dataSource,
    v.composeCode,
    resolveSerializedTitle(v),
  );

const deserializeMeasure = (v: any) => {
  const className = (v as SerializedObject).__serializable;
  switch (className) {
    case 'DimensionalBaseMeasure':
      return deserializeDimensionalBaseMeasure(v);
    case 'DimensionalCalculatedMeasure':
      return deserializeDimensionalCalculatedMeasure(v);
    case 'DimensionalMeasureTemplate':
      return deserializeDimensionalMeasureTemplate(v);
    default:
      return v;
  }
};

const deserializeFilter = (v: any): any => {
  const className = (v as SerializedObject).__serializable;
  switch (className) {
    case 'MembersFilter':
      return new MembersFilter(
        deserializeAttribute(v.attribute),
        v.members,
        v.config.backgroundFilter
          ? { ...v.config, backgroundFilter: deserializeFilter(v.config.backgroundFilter) }
          : v.config,
        v.composeCode,
      );
    case 'DateMeasureMembersFilter':
      return new DateMeasureMembersFilter(
        deserializeMeasure(v.measure),
        deserializeAttribute(v.attribute) as DimensionalLevelAttribute,
        v.members,
        v.config?.backgroundFilter
          ? { ...v.config, backgroundFilter: deserializeFilter(v.config.backgroundFilter) }
          : v.config,
        v.composeCode,
        true,
      );
    case 'DateMeasureRelativeFilter':
      return new DateMeasureRelativeFilter(
        deserializeMeasure(v.measure),
        deserializeAttribute(v.attribute) as DimensionalLevelAttribute,
        v.offset,
        v.count,
        v.operator,
        v.anchor,
        v.config,
        v.composeCode,
        true,
      );
    case 'LogicalAttributeFilter':
      return new LogicalAttributeFilter(
        v.filters.map((f: any) => deserializeFilter(f)),
        v.operator,
        v.config,
        v.composeCode,
      );
    case 'CascadingFilter':
      return new CascadingFilter(
        v._filters.map((f: any) => deserializeFilter(f)),
        v.config,
        v.composeCode,
      );
    case 'ExcludeFilter':
      return new ExcludeFilter(
        deserializeFilter(v.filter),
        v.input ? deserializeFilter(v.input) : undefined,
        v.config,
        v.composeCode,
      );
    case 'MeasureFilter':
      return new MeasureFilter(
        deserializeAttribute(v.attribute),
        deserializeMeasure(v.measure),
        v.operatorA,
        v.valueA,
        v.operatorB,
        v.valueB,
        v.config,
        v.composeCode,
      );
    case 'RankingFilter':
      return new RankingFilter(
        deserializeAttribute(v.attribute),
        deserializeMeasure(v.measure),
        v.operator,
        v.count,
        v.config,
        v.composeCode,
      );
    case 'MeasureRankingFilter':
      return new MeasureRankingFilter(
        deserializeMeasure(v.measure),
        v.operator,
        v.count,
        v.config,
        v.composeCode,
      );
    case 'NumericFilter':
      return new NumericFilter(
        deserializeAttribute(v.attribute),
        v.operatorA,
        v.valueA,
        v.operatorB,
        v.valueB,
        v.config,
        v.composeCode,
      );
    case 'TextFilter':
      return new TextFilter(
        deserializeAttribute(v.attribute),
        v.operatorA,
        v.valueA,
        v.config,
        v.composeCode,
      );
    case 'EmptyFilter':
      return new EmptyFilter(deserializeAttribute(v.attribute), v.not, v.config, v.composeCode);
    case 'DateRangeFilter': {
      const { valueA, valueB } = v;

      return new DateRangeFilter(
        deserializeAttribute(v.attribute) as DimensionalLevelAttribute,
        valueA,
        valueB,
        v.config,
        v.composeCode,
        v.operatorA,
        v.operatorB,
      );
    }
    case 'RelativeDateFilter':
      return new RelativeDateFilter(
        deserializeAttribute(v.attribute) as DimensionalLevelAttribute,
        v.offset,
        v.count,
        v.operator,
        v.anchor,
        v.config,
        v.composeCode,
      );
    case 'CustomFilter':
      return new CustomFilter(
        deserializeAttribute(v.attribute),
        v.jaqlExpression,
        v.config,
        v.composeCode,
      );
    default:
      return v;
  }
};

SuperJSON.registerCustom<JaqlElement, any>(
  {
    isApplicable: isInstanceOf(isJaqlElement),
    serialize: (v) => v.serialize(),
    deserialize: (v) => deserializeJaqlElement(v),
  },
  'JaqlElement',
);

SuperJSON.registerCustom<DimensionalAttribute, any>(
  {
    isApplicable: isInstanceOf(isDimensionalAttribute),
    serialize: (v) => v.serialize(),
    deserialize: (v) => deserializeDimensionalAttribute(v),
  },
  'DimensionalAttribute',
);

SuperJSON.registerCustom<DimensionalLevelAttribute, any>(
  {
    isApplicable: isInstanceOf(isDimensionalLevelAttribute),
    serialize: (v) => v.serialize(),
    deserialize: (v) => deserializeDimensionalLevelAttribute(v),
  },
  'DimensionalLevelAttribute',
);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
SuperJSON.registerCustom<DimensionalCalculatedAttribute, any>(
  {
    isApplicable: isInstanceOf(isDimensionalCalculatedAttribute),
    serialize: (v) => v.serialize(),
    deserialize: (v) => deserializeDimensionalCalculatedAttribute(v),
  },
  'DimensionalCalculatedAttribute',
);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
SuperJSON.registerCustom<DimensionalCalculatedLevelAttribute, any>(
  {
    isApplicable: isInstanceOf(isDimensionalCalculatedLevelAttribute),
    serialize: (v) => v.serialize(),
    deserialize: (v) => deserializeDimensionalCalculatedLevelAttribute(v),
  },
  'DimensionalCalculatedLevelAttribute',
);

SuperJSON.registerCustom<DimensionalDimension, any>(
  {
    isApplicable: isInstanceOf(isDimensionalDimension),
    serialize: (v) => v.serialize(),
    deserialize: (v) => deserializeDimensionalDimension(v),
  },
  'DimensionalDimension',
);

SuperJSON.registerCustom<DimensionalDateDimension, any>(
  {
    isApplicable: isInstanceOf(isDimensionalDateDimension),
    serialize: (v) => v.serialize(),
    deserialize: (v) => deserializeDimensionalDateDimension(v),
  },
  'DimensionalDateDimension',
);

SuperJSON.registerCustom<DimensionalBaseMeasure, any>(
  {
    isApplicable: isInstanceOf(isDimensionalBaseMeasure),
    serialize: (v) => v.serialize(),
    deserialize: (v) => deserializeDimensionalBaseMeasure(v),
  },
  'DimensionalBaseMeasure',
);

SuperJSON.registerCustom<DimensionalCalculatedMeasure, any>(
  {
    isApplicable: isInstanceOf(isDimensionalCalculatedMeasure),
    serialize: (v) => v.serialize(),
    deserialize: (v) => deserializeDimensionalCalculatedMeasure(v),
  },
  'DimensionalCalculatedMeasure',
);

SuperJSON.registerCustom<DimensionalMeasureTemplate, any>(
  {
    isApplicable: isInstanceOf(isDimensionalMeasureTemplate),
    serialize: (v) => v.serialize(),
    deserialize: (v) => deserializeDimensionalMeasureTemplate(v),
  },
  'DimensionalMeasureTemplate',
);

SuperJSON.registerCustom<MembersFilter, any>(
  {
    isApplicable: isInstanceOf(isMembersFilter),
    serialize: (v) => v.serialize(),
    deserialize: (v) => deserializeFilter(v),
  },
  'MembersFilter',
);

/* superjson's JSONValue constraint rejects our JSONObject, so every registration in this file
   passes `any`, and these two pass `any` like every other registration in this file. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
SuperJSON.registerCustom<DateMeasureMembersFilter, any>(
  {
    isApplicable: isInstanceOf(isDateMeasureMembersFilter),
    serialize: (v) => v.serialize(),
    deserialize: (v) => deserializeFilter(v),
  },
  'DateMeasureMembersFilter',
);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
SuperJSON.registerCustom<DateMeasureRelativeFilter, any>(
  {
    isApplicable: isInstanceOf(isDateMeasureRelativeFilter),
    serialize: (v) => v.serialize(),
    deserialize: (v) => deserializeFilter(v),
  },
  'DateMeasureRelativeFilter',
);

SuperJSON.registerCustom<LogicalAttributeFilter, any>(
  {
    isApplicable: isInstanceOf(isLogicalAttributeFilter),
    serialize: (v) => v.serialize(),
    deserialize: (v) => deserializeFilter(v),
  },
  'LogicalAttributeFilter',
);

SuperJSON.registerCustom<CascadingFilter, any>(
  {
    isApplicable: isInstanceOf(isCascadingFilter),
    serialize: (v) => v.serialize(),
    deserialize: (v) => deserializeFilter(v),
  },
  'CascadingFilter',
);

SuperJSON.registerCustom<ExcludeFilter, any>(
  {
    isApplicable: isInstanceOf(isExcludeFilter),
    serialize: (v) => v.serialize(),
    deserialize: (v) => deserializeFilter(v),
  },
  'ExcludeFilter',
);

// Do not register DoubleOperatorFilter as it is extended by other filters

SuperJSON.registerCustom<MeasureFilter, any>(
  {
    isApplicable: isInstanceOf(isMeasureFilter),
    serialize: (v) => v.serialize(),
    deserialize: (v) => deserializeFilter(v),
  },
  'MeasureFilter',
);

SuperJSON.registerCustom<RankingFilter, any>(
  {
    isApplicable: isInstanceOf(isRankingFilter),
    serialize: (v) => v.serialize(),
    deserialize: (v) => deserializeFilter(v),
  },
  'RankingFilter',
);

SuperJSON.registerCustom<MeasureRankingFilter, any>(
  {
    isApplicable: isInstanceOf(isMeasureRankingFilter),
    serialize: (v) => v.serialize(),
    deserialize: (v) => deserializeFilter(v),
  },
  'MeasureRankingFilter',
);

SuperJSON.registerCustom<NumericFilter, any>(
  {
    isApplicable: isInstanceOf(isNumericFilter),
    serialize: (v) => v.serialize(),
    deserialize: (v) => deserializeFilter(v),
  },
  'NumericFilter',
);

SuperJSON.registerCustom<TextFilter, any>(
  {
    isApplicable: isInstanceOf(isTextFilter),
    serialize: (v) => v.serialize(),
    deserialize: (v) => deserializeFilter(v),
  },
  'TextFilter',
);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
SuperJSON.registerCustom<EmptyFilter, any>(
  {
    isApplicable: isInstanceOf(isEmptyFilter),
    serialize: (v) => v.serialize(),
    deserialize: (v) => deserializeFilter(v),
  },
  'EmptyFilter',
);

SuperJSON.registerCustom<DateRangeFilter, any>(
  {
    isApplicable: isInstanceOf(isDateRangeFilter),
    serialize: (v) => v.serialize(),
    deserialize: (v) => deserializeFilter(v),
  },
  'DateRangeFilter',
);

SuperJSON.registerCustom<RelativeDateFilter, any>(
  {
    isApplicable: isInstanceOf(isRelativeDateFilter),
    serialize: (v) => v.serialize(),
    deserialize: (v) => deserializeFilter(v),
  },
  'RelativeDateFilter',
);

SuperJSON.registerCustom<CustomFilter, any>(
  {
    isApplicable: isInstanceOf(isCustomFilter),
    serialize: (v) => v.serialize(),
    deserialize: (v) => deserializeFilter(v),
  },
  'CustomFilter',
);

/**
 * Utility to stringify and parse CSDK JS objects to JSON and vice versa.
 * JS objects can contain class instances of dimensional elements (e.g., attributes/dimensions, measures, filters).
 *
 * The utility uses `superjson` under the hood.
 *
 * @sisenseInternal
 */
export const CustomSuperJSON = SuperJSON;

/**
 * Type alias for the result of the `CustomSuperJSON` utility.
 *
 * @sisenseInternal
 */
export type CustomSuperJSONResult = SuperJSONResult;
