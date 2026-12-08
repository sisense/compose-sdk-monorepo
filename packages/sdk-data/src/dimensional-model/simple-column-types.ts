/**
 * Checks whether a column type name denotes an integer type (for example `int`, `bigint`, `int64`).
 *
 * @param type - Column type name as reported by the data source; matched case-insensitively.
 * @returns `true` when the type is a known integer type; `false` for an empty or unknown type.
 * @internal
 */
export const isInteger = (type: string): boolean => {
  if (!type) {
    return false;
  }
  return [
    '__int4',
    '__int8',
    'int',
    'tinyint',
    'bigint',
    'int2',
    'int4',
    'int8',
    'smallint',
    'mediumint',
    'serial',
    'integer',
    'byteint',
    'int64',
  ].includes(type.toLowerCase());
};

/**
 * Checks whether a column type name denotes a decimal (floating-point or fixed-point) type,
 * including the `basemeasure` and `calculatedmeasure` measure types.
 *
 * @param type - Column type name as reported by the data source; matched case-insensitively.
 * @returns `true` when the type is a known decimal type; `false` for an empty or unknown type.
 * @internal
 */
export const isDecimal = (type: string): boolean => {
  if (!type) {
    return false;
  }
  return [
    'basemeasure',
    'calculatedmeasure',
    'float',
    'float4',
    'float8',
    'double precision',
    'double',
    'numeric',
    'decimal',
    'real',
    'number',
    'float64',
  ].includes(type.toLowerCase());
};

/**
 * Checks whether a column type name denotes any numeric type: integer, decimal, or
 * `numeric-attribute`.
 *
 * @param type - Column type name as reported by the data source. Integer and decimal names are
 *   matched case-insensitively; `numeric-attribute` must match exactly.
 * @returns `true` when the type is numeric.
 * @internal
 */
export const isNumber = (type: string): boolean => {
  return isInteger(type) || isDecimal(type) || type === 'numeric-attribute';
};

/**
 * Checks whether a column type name denotes a text type (for example `varchar`, `text`,
 * `json`, `text-attribute`).
 *
 * @param type - Column type name as reported by the data source; matched case-insensitively.
 * @returns `true` when the type is a known text type; `false` for an empty or unknown type.
 * @internal
 */
export const isText = (type: string): boolean => {
  if (!type) {
    return false;
  }
  return [
    'textdimension',
    'string',
    'varchar',
    'text',
    'ntext',
    'char',
    'character',
    'character varying',
    'smalltext',
    'nchar',
    'nvarchar',
    'json',
    'jsonb',
    'object',
    'text-attribute',
  ].includes(type.toLowerCase());
};

/**
 * Checks whether a column type name denotes a date, time, or timestamp type, with or without
 * time zone.
 *
 * @param type - Column type name as reported by the data source; matched case-insensitively.
 * @returns `true` when the type is a known date/time type; `false` for an empty or unknown type.
 * @internal
 */
export const isDatetime = (type: string): boolean => {
  if (!type) {
    return false;
  }
  return [
    'datelevel',
    'date',
    'time',
    'datetime',
    'timestamp without time zone',
    'timestamp',
    'timestamp with time zone',
    'timestamp(6)',
    'timestamp_tz',
    'timestamp_ntz',
    'timestamp_ltz',
    'timestampltz',
    'timestampntz',
    'timestamptz',
    'datetime64[ns]',
    'timewithtimezone',
    'timestampwithtimezone',
    'timestamp_with_timezone',
  ].includes(type.toLowerCase());
};

/**
 * Checks whether a column type name denotes a boolean type (`bool`, `boolean`, `bit`, `logical`).
 *
 * @param type - Column type name as reported by the data source; matched case-insensitively.
 * @returns `true` when the type is a known boolean type; `false` for an empty or unknown type.
 * @internal
 */
export const isBoolean = (type: string): boolean => {
  if (!type) {
    return false;
  }
  return ['bool', 'boolean', 'bit', 'logical'].includes(type.toLowerCase());
};

/**
 * @internal
 */
export type SimpleColumnType = 'number' | 'text' | 'datetime' | 'boolean';

/**
 * Maps a data-source column type name to one of the four simple column types.
 *
 * @param type - Column type name as reported by the data source.
 * @returns The simple column type, checked in the order number, datetime, text, boolean;
 *   unrecognized types fall back to `'text'`.
 * @internal
 */
export const simpleColumnType = (type: string): SimpleColumnType => {
  if (isNumber(type)) {
    return 'number';
  }
  if (isDatetime(type)) {
    return 'datetime';
  }
  if (isText(type)) {
    return 'text';
  }
  if (isBoolean(type)) {
    return 'boolean';
  }
  return 'text';
};
