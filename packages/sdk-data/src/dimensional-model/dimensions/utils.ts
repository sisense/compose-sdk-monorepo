import type { DataSource } from '../../interfaces.js';
import { isDataSourceInfo } from '../../utils.js';
import { createAttribute } from '../attributes/attributes.js';
import { normalizeName } from '../base.js';
import type { Attribute, Dimension } from '../interfaces.js';
import type { DataSourceField } from '../types.js';
import { createDateDimension, createDimension } from './dimensions.js';

/**
 * Function to convert data source fields to dimensions.
 *
 * @param fields - The data source fields to convert.
 * @param dataSource - The data source title.
 * @returns - The dimensions created from the data source fields.
 * @internal
 */
export function getDimensionsFromDataSourceFields(
  fields: DataSourceField[],
  dataSource: DataSource,
): Dimension[] {
  const attributeEntries = fields.map((field) => createAttributeEntry(field, dataSource));

  const groupedConfigs = groupAttributesByDimension(attributeEntries);
  return Object.values(groupedConfigs).map((config) => createDimension(config));
}

/**
 * Given a DataSourceField and the data source title, creates an attribute entry
 * that includes the dimension name, attribute name, and the attribute itself.
 *
 * @param field - The data source field (column) to convert.
 * @param dataSource - The data source, as a name or a data source info object; a name is treated
 *   as a non-live data source.
 * @returns The field's table as a dimension definition (`id`, `name`, `description`) and the
 *   field as an attribute, or as a date dimension for a `datetime` field.
 */
const createAttributeEntry = (
  field: DataSourceField,
  dataSource: DataSource,
): {
  dimension: DimensionDefinition;
  attribute: Attribute;
} => {
  const dimensionId = field.table;
  const dimensionName = field.tableTitle || dimensionId;
  const attributeId = field.id;
  const identityName = field.column;
  const title = field.title !== identityName ? field.title : undefined;
  const dataSourceConfig = isDataSourceInfo(dataSource)
    ? dataSource
    : { title: dataSource, live: false };

  const attributeConfig = {
    name: identityName,
    ...(title ? { title } : {}),
    expression: attributeId,
    dataSource: dataSourceConfig,
    description: field.description,
    indexed: field.indexed,
    merged: field.merged,
  };

  const attribute =
    field.dimtype === 'datetime'
      ? createDateDimension(attributeConfig)
      : createAttribute({
          ...attributeConfig,
          type: field.dimtype === 'text' ? 'text-attribute' : 'numeric-attribute',
        });

  return {
    dimension: {
      id: dimensionId,
      name: dimensionName,
      description: field.tableDescription,
    },
    attribute,
  };
};

/**
 * Raw definition of a dimension taken from DataSourceField.
 */
type DimensionDefinition = {
  id: string;
  name: string;
  description?: string | null;
};

type DimensionConfig = {
  expression: string;
  name: string;
} & Record<Exclude<string, 'name'>, Attribute>;

type DimensionConfigMap = Record<string, DimensionConfig>;

/**
 * Keys that `createDimension` reads directly from its config object.
 * An attribute stored under any of these keys would be mistaken for a reserved
 * dimension property (e.g. a column named "title" would overwrite the dimension's
 * title with an attribute object). Such attributes are keyed by their unique
 * expression instead to avoid the collision.
 *
 * @internal
 */
const RESERVED_DIMENSION_CONFIG_KEYS = new Set([
  'id',
  'name',
  'title',
  'desc',
  'description',
  'expression',
  'dim',
  'dimtype',
  'type',
  'sort',
  'dataSource',
  'indexed',
  'merged',
  'attributes',
  'dimensions',
  'defaultAttribute',
]);

/**
 * Groups an array of attribute entries by their dimension name.
 * Returns an object whose keys are dimension names and values are configuration objects
 * that can be passed to createDimension.
 *
 * @param entries - Attribute entries, each with its dimension definition.
 * @returns Dimension configs keyed by dimension name; each attribute is keyed by its normalized
 *   name, or by its expression when that name collides with a reserved dimension config key.
 */
const groupAttributesByDimension = (
  entries: { dimension: DimensionDefinition; attribute: Attribute }[],
): DimensionConfigMap =>
  entries.reduce<DimensionConfigMap>((acc, { dimension, attribute }) => {
    const dimensionConfig: DimensionConfig = acc[dimension.name] || {
      name: dimension.name,
      expression: dimension.id,
      description: dimension.description,
    };

    const normalizedName = normalizeName(attribute.name);
    const safeAttributeName = RESERVED_DIMENSION_CONFIG_KEYS.has(normalizedName)
      ? attribute.expression
      : normalizedName;

    return {
      ...acc,
      [dimension.name]: {
        ...dimensionConfig,
        [safeAttributeName]: attribute,
      },
    };
  }, {});
