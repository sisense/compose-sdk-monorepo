import type {
  Attribute,
  Dimension,
  JaqlDataSource,
  JSONObject,
  MeasureContext,
  MetadataItem,
} from '@sisense/sdk-data';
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
// An attribute, dimension or measure class also needs a `Serialized*` JSON type, added to its
// family's union (SerializedAttribute, SerializedDimension or SerializedMeasure).
// Formula contexts reuse those dispatchers, so they need no separate entry.
// Without the registration, an instance passes through as a plain object, and the next serialize
// after a JSON round trip calls `.serialize()` on that plain object and throws.
// The coverage test in custom-superjson.test.ts fails when a class is missing.

interface SerializedObject extends JSONObject {
  __serializable: string;
}

/** The JSON object type superjson requires of a serialized form; superjson does not export it. */
type SuperJSONObject = Extract<SuperJSONResult['json'], { [key: string]: unknown }>;

/** An element with a `serialize()` method, as every registered class has. */
type SerializableElement = { serialize(): JSONObject };

/**
 * Serializes an element for superjson. `serialize()` writes plain JSON, but its `JSONObject` type
 * also admits a `FunctionCall`, which superjson's JSON type rejects, so the result is retyped.
 *
 * @param element - The element to serialize.
 * @returns The element's `serialize()` output.
 */
const serializeElement = (element: SerializableElement): SuperJSONObject =>
  element.serialize() as SuperJSONObject;

/* The JSON each `deserialize*` function reads: what the class's `serialize()` writes, typed as the
   class constructor takes it. Nested elements are serialized JSON of their own family. */

/** Fields `DimensionalElement.serialize()` writes for every element; older blobs may omit `title`. */
type SerializedElementBase<C extends string> = {
  __serializable: C;
  name: string;
  title?: string;
  type?: string;
  description?: string;
  sort?: Sort;
  dataSource?: JaqlDataSource;
  composeCode?: string;
};

type SerializedAttributeFields = {
  expression: string;
  panel?: string;
  indexed?: boolean;
  merged?: boolean;
};

type SerializedLevelFields = { granularity: string; format?: string };

type SerializedCalculatedFields = { context?: Record<string, unknown>; datatype?: string };

type SerializedJaqlElement = {
  __serializable: 'JaqlElement';
  metadataItem: MetadataItem;
  type: string;
};

type SerializedDimensionalAttribute = SerializedElementBase<'DimensionalAttribute'> &
  SerializedAttributeFields;

type SerializedDimensionalLevelAttribute = SerializedElementBase<'DimensionalLevelAttribute'> &
  SerializedAttributeFields &
  SerializedLevelFields;

type SerializedDimensionalCalculatedAttribute =
  SerializedElementBase<'DimensionalCalculatedAttribute'> &
    SerializedAttributeFields &
    SerializedCalculatedFields;

type SerializedDimensionalCalculatedLevelAttribute =
  SerializedElementBase<'DimensionalCalculatedLevelAttribute'> &
    SerializedAttributeFields &
    SerializedLevelFields &
    SerializedCalculatedFields;

type SerializedDimensionalDimension = SerializedElementBase<'DimensionalDimension'> & {
  expression: string;
  attributes: SerializedAttribute[];
  dimensions: SerializedDimension[];
  defaultAttribute?: SerializedAttribute;
};

type SerializedDimensionalDateDimension = SerializedElementBase<'DimensionalDateDimension'> & {
  expression: string;
  indexed?: boolean;
  merged?: boolean;
};

type SerializedDimension = SerializedDimensionalDimension | SerializedDimensionalDateDimension;

/** A dimension is also an attribute, so a filter or measure may hold one. */
type SerializedAttribute =
  | SerializedDimensionalAttribute
  | SerializedDimensionalLevelAttribute
  | SerializedDimensionalCalculatedAttribute
  | SerializedDimensionalCalculatedLevelAttribute
  | SerializedDimension;

type SerializedDimensionalBaseMeasure = SerializedElementBase<'DimensionalBaseMeasure'> & {
  attribute: SerializedAttribute;
  aggregation: string;
  format?: string;
};

type SerializedDimensionalCalculatedMeasure =
  SerializedElementBase<'DimensionalCalculatedMeasure'> & {
    expression: string;
    format?: string;
  } & SerializedCalculatedFields;

type SerializedDimensionalMeasureTemplate = SerializedElementBase<'DimensionalMeasureTemplate'> & {
  attribute: SerializedAttribute;
  format?: string;
};

type SerializedMeasure =
  | SerializedDimensionalBaseMeasure
  | SerializedDimensionalCalculatedMeasure
  | SerializedDimensionalMeasureTemplate;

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

/** The name fields of a serialized element. */
type SerializedElementNames = { name?: string; title?: string };

/**
 * Reads the display label from serialized element JSON (older blobs may omit `title`).
 *
 * @param v - The serialized element.
 * @returns Its `title`, else its `name`, else an empty string.
 */
const resolveSerializedTitle = (v: SerializedElementNames) => v.title ?? v.name ?? '';

const deserializeJaqlElement = (v: SerializedJaqlElement) =>
  new JaqlElement(v.metadataItem, v.type);

const deserializeDimensionalAttribute = (v: SerializedDimensionalAttribute) =>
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

const deserializeDimensionalLevelAttribute = (v: SerializedDimensionalLevelAttribute) =>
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

const deserializeDimensionalCalculatedAttribute = (v: SerializedDimensionalCalculatedAttribute) =>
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

const deserializeDimensionalCalculatedLevelAttribute = (
  v: SerializedDimensionalCalculatedLevelAttribute,
) =>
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

const deserializeAttribute = (v: SerializedAttribute): Attribute => {
  const className = v.__serializable;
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

const deserializeDimensionalDimension = (v: SerializedDimensionalDimension) =>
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

const deserializeDimensionalDateDimension = (v: SerializedDimensionalDateDimension) =>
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

function deserializeDimension(v: SerializedDimension): Dimension {
  const className = v.__serializable;
  switch (className) {
    case 'DimensionalDimension':
      return deserializeDimensionalDimension(v);
    case 'DimensionalDateDimension':
      return deserializeDimensionalDateDimension(v);
    default:
      return v;
  }
}

const deserializeDimensionalBaseMeasure = (v: SerializedDimensionalBaseMeasure) =>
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
  // The `in` check above guarantees the tag. `serialize()` writes the class name as the tag, so a
  // 'JaqlElement' entry is what `JaqlElement.serialize()` wrote.
  if ((value as SerializedObject).__serializable === 'JaqlElement') {
    return deserializeJaqlElement(value as SerializedJaqlElement);
  }
  for (const revive of [
    deserializeAttribute,
    deserializeDimension,
    deserializeMeasure,
    deserializeFilter,
  ]) {
    const revived: unknown = revive(value);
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

const deserializeDimensionalCalculatedMeasure = (v: SerializedDimensionalCalculatedMeasure) =>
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

const deserializeDimensionalMeasureTemplate = (v: SerializedDimensionalMeasureTemplate) =>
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

function deserializeMeasure(v: SerializedMeasure) {
  const className = v.__serializable;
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
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- superjson's JSON type can't reach a filter shape without a double cast
function deserializeFilter(v: any): any {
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
        v.filters.map((f: unknown) => deserializeFilter(f)),
        v.operator,
        v.config,
        v.composeCode,
      );
    case 'CascadingFilter':
      return new CascadingFilter(
        v._filters.map((f: unknown) => deserializeFilter(f)),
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
        // The filter ranks by a base or a calculated measure, so its serialized measure revives as
        // one of those two.
        deserializeMeasure(v.measure) as DimensionalBaseMeasure | DimensionalCalculatedMeasure,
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
}

/* superjson calls a registration's `deserialize` only with the JSON that the same registration's
   `serialize` wrote under its name, so each `v` below is that class's `serialize()` output, typed
   as its `Serialized*` shape. */
SuperJSON.registerCustom<JaqlElement, SuperJSONObject>(
  {
    isApplicable: isInstanceOf(isJaqlElement),
    serialize: serializeElement,
    deserialize: (v) => deserializeJaqlElement(v as SerializedJaqlElement),
  },
  'JaqlElement',
);

SuperJSON.registerCustom<DimensionalAttribute, SuperJSONObject>(
  {
    isApplicable: isInstanceOf(isDimensionalAttribute),
    serialize: serializeElement,
    deserialize: (v) => deserializeDimensionalAttribute(v as SerializedDimensionalAttribute),
  },
  'DimensionalAttribute',
);

SuperJSON.registerCustom<DimensionalLevelAttribute, SuperJSONObject>(
  {
    isApplicable: isInstanceOf(isDimensionalLevelAttribute),
    serialize: serializeElement,
    deserialize: (v) =>
      deserializeDimensionalLevelAttribute(v as SerializedDimensionalLevelAttribute),
  },
  'DimensionalLevelAttribute',
);

SuperJSON.registerCustom<DimensionalCalculatedAttribute, SuperJSONObject>(
  {
    isApplicable: isInstanceOf(isDimensionalCalculatedAttribute),
    serialize: serializeElement,
    deserialize: (v) =>
      deserializeDimensionalCalculatedAttribute(v as SerializedDimensionalCalculatedAttribute),
  },
  'DimensionalCalculatedAttribute',
);

SuperJSON.registerCustom<DimensionalCalculatedLevelAttribute, SuperJSONObject>(
  {
    isApplicable: isInstanceOf(isDimensionalCalculatedLevelAttribute),
    serialize: serializeElement,
    deserialize: (v) =>
      deserializeDimensionalCalculatedLevelAttribute(
        v as SerializedDimensionalCalculatedLevelAttribute,
      ),
  },
  'DimensionalCalculatedLevelAttribute',
);

SuperJSON.registerCustom<DimensionalDimension, SuperJSONObject>(
  {
    isApplicable: isInstanceOf(isDimensionalDimension),
    serialize: serializeElement,
    deserialize: (v) => deserializeDimensionalDimension(v as SerializedDimensionalDimension),
  },
  'DimensionalDimension',
);

SuperJSON.registerCustom<DimensionalDateDimension, SuperJSONObject>(
  {
    isApplicable: isInstanceOf(isDimensionalDateDimension),
    serialize: serializeElement,
    deserialize: (v) =>
      deserializeDimensionalDateDimension(v as SerializedDimensionalDateDimension),
  },
  'DimensionalDateDimension',
);

SuperJSON.registerCustom<DimensionalBaseMeasure, SuperJSONObject>(
  {
    isApplicable: isInstanceOf(isDimensionalBaseMeasure),
    serialize: serializeElement,
    deserialize: (v) => deserializeDimensionalBaseMeasure(v as SerializedDimensionalBaseMeasure),
  },
  'DimensionalBaseMeasure',
);

SuperJSON.registerCustom<DimensionalCalculatedMeasure, SuperJSONObject>(
  {
    isApplicable: isInstanceOf(isDimensionalCalculatedMeasure),
    serialize: serializeElement,
    deserialize: (v) =>
      deserializeDimensionalCalculatedMeasure(v as SerializedDimensionalCalculatedMeasure),
  },
  'DimensionalCalculatedMeasure',
);

SuperJSON.registerCustom<DimensionalMeasureTemplate, SuperJSONObject>(
  {
    isApplicable: isInstanceOf(isDimensionalMeasureTemplate),
    serialize: serializeElement,
    deserialize: (v) =>
      deserializeDimensionalMeasureTemplate(v as SerializedDimensionalMeasureTemplate),
  },
  'DimensionalMeasureTemplate',
);

SuperJSON.registerCustom<MembersFilter, SuperJSONObject>(
  {
    isApplicable: isInstanceOf(isMembersFilter),
    serialize: serializeElement,
    deserialize: (v) => deserializeFilter(v),
  },
  'MembersFilter',
);

SuperJSON.registerCustom<DateMeasureMembersFilter, SuperJSONObject>(
  {
    isApplicable: isInstanceOf(isDateMeasureMembersFilter),
    serialize: serializeElement,
    deserialize: (v) => deserializeFilter(v),
  },
  'DateMeasureMembersFilter',
);

SuperJSON.registerCustom<DateMeasureRelativeFilter, SuperJSONObject>(
  {
    isApplicable: isInstanceOf(isDateMeasureRelativeFilter),
    serialize: serializeElement,
    deserialize: (v) => deserializeFilter(v),
  },
  'DateMeasureRelativeFilter',
);

SuperJSON.registerCustom<LogicalAttributeFilter, SuperJSONObject>(
  {
    isApplicable: isInstanceOf(isLogicalAttributeFilter),
    serialize: serializeElement,
    deserialize: (v) => deserializeFilter(v),
  },
  'LogicalAttributeFilter',
);

SuperJSON.registerCustom<CascadingFilter, SuperJSONObject>(
  {
    isApplicable: isInstanceOf(isCascadingFilter),
    serialize: serializeElement,
    deserialize: (v) => deserializeFilter(v),
  },
  'CascadingFilter',
);

SuperJSON.registerCustom<ExcludeFilter, SuperJSONObject>(
  {
    isApplicable: isInstanceOf(isExcludeFilter),
    serialize: serializeElement,
    deserialize: (v) => deserializeFilter(v),
  },
  'ExcludeFilter',
);

// Do not register DoubleOperatorFilter as it is extended by other filters

SuperJSON.registerCustom<MeasureFilter, SuperJSONObject>(
  {
    isApplicable: isInstanceOf(isMeasureFilter),
    serialize: serializeElement,
    deserialize: (v) => deserializeFilter(v),
  },
  'MeasureFilter',
);

SuperJSON.registerCustom<RankingFilter, SuperJSONObject>(
  {
    isApplicable: isInstanceOf(isRankingFilter),
    serialize: serializeElement,
    deserialize: (v) => deserializeFilter(v),
  },
  'RankingFilter',
);

SuperJSON.registerCustom<MeasureRankingFilter, SuperJSONObject>(
  {
    isApplicable: isInstanceOf(isMeasureRankingFilter),
    serialize: serializeElement,
    deserialize: (v) => deserializeFilter(v),
  },
  'MeasureRankingFilter',
);

SuperJSON.registerCustom<NumericFilter, SuperJSONObject>(
  {
    isApplicable: isInstanceOf(isNumericFilter),
    serialize: serializeElement,
    deserialize: (v) => deserializeFilter(v),
  },
  'NumericFilter',
);

SuperJSON.registerCustom<TextFilter, SuperJSONObject>(
  {
    isApplicable: isInstanceOf(isTextFilter),
    serialize: serializeElement,
    deserialize: (v) => deserializeFilter(v),
  },
  'TextFilter',
);

SuperJSON.registerCustom<EmptyFilter, SuperJSONObject>(
  {
    isApplicable: isInstanceOf(isEmptyFilter),
    serialize: serializeElement,
    deserialize: (v) => deserializeFilter(v),
  },
  'EmptyFilter',
);

SuperJSON.registerCustom<DateRangeFilter, SuperJSONObject>(
  {
    isApplicable: isInstanceOf(isDateRangeFilter),
    serialize: serializeElement,
    deserialize: (v) => deserializeFilter(v),
  },
  'DateRangeFilter',
);

SuperJSON.registerCustom<RelativeDateFilter, SuperJSONObject>(
  {
    isApplicable: isInstanceOf(isRelativeDateFilter),
    serialize: serializeElement,
    deserialize: (v) => deserializeFilter(v),
  },
  'RelativeDateFilter',
);

SuperJSON.registerCustom<CustomFilter, SuperJSONObject>(
  {
    isApplicable: isInstanceOf(isCustomFilter),
    serialize: serializeElement,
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
