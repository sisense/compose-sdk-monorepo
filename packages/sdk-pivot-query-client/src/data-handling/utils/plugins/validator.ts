import { PluginsPanelFields } from '../../constants.js';
import {
  DimensionMetadata,
  DimensionOptions,
  DimensionTarget,
  MeasureMetadata,
  MeasureOptions,
  Metadata,
  Target,
  ValueTarget,
} from './types.js';

/**
 * Whether the target matches any of the metadata items by the given fields.
 *
 * This is the Pivot 2.0 rule, which existing scripts rely on: a field restricts nothing when it is
 * empty (`''`, `0`, `null`) in the target or in the cell. A cell that has no such field at all does
 * not match.
 *
 * @param target - The target rules.
 * @param metadata - The metadata items of the cell.
 * @param options - The fields to compare.
 * @returns Whether an item matches.
 */
function fieldsComparator(
  target: DimensionTarget | ValueTarget,
  metadata: Array<DimensionMetadata | MeasureMetadata>,
  options: DimensionOptions | MeasureOptions,
) {
  // Plugin field names are dynamic, so index the union targets/metadata as records.
  const targetRecord = target as Record<string, unknown>;

  return metadata.some((metadataItem) => {
    const metadataRecord = metadataItem as Record<string, unknown>;

    return options.fields.every((field) => {
      const expected = targetRecord[field];
      const actual = metadataRecord[field];
      if (!expected) {
        return true;
      }
      if (actual === undefined) {
        return false;
      }
      if (!actual) {
        return true;
      }
      return Array.isArray(expected) ? expected.includes(actual) : expected === actual;
    });
  });
}

/**
 * Validate metadata by target type
 *
 * @param {Array<string>} target - types of cells
 * @param {Array<string>} metadata - current cell type
 * @returns {boolean} validation result
 */
const isValidType = (target: Array<string>, metadata: Array<string> = []) => {
  let valid = false;
  if (!metadata || !metadata.length) {
    return false;
  }

  if (target.length === 0) {
    return true;
  }

  target.forEach((type) => {
    if (metadata.includes(type)) {
      valid = true;
    }
  });
  return valid;
};

/**
 * Validate metadata with target
 *
 * @param {DimensionTarget} target - target rows
 * @param {Array<DimensionMetadata>} dimMetadata - array of rows or columns in metadata
 * @returns {boolean} validation result
 */
const isValidDimension = (
  target: Array<DimensionTarget>,
  dimMetadata: Array<DimensionMetadata>,
  // eslint-disable-next-line sonarjs/cognitive-complexity
) => {
  // validate by indexes || dimension & member || title

  let valid = true;

  if (!dimMetadata || !dimMetadata.length) {
    valid = false;
  } else {
    target.forEach((dimTarget: DimensionTarget) => {
      if (dimTarget.index) {
        const currentPanel = dimMetadata[dimMetadata.length - 1];
        valid =
          valid &&
          fieldsComparator(dimTarget, [currentPanel], { fields: [PluginsPanelFields.INDEX] });
      }

      if (dimTarget.dim) {
        const namedTarget: DimensionTarget = {
          ...dimTarget,
          name: dimTarget.dim,
          member: dimTarget.members || dimTarget.member,
        };

        valid =
          valid &&
          fieldsComparator(namedTarget, dimMetadata, {
            fields: [PluginsPanelFields.NAME, PluginsPanelFields.MEMBER],
          });
      }

      if (dimTarget.title) {
        const currentPanel = dimMetadata[dimMetadata.length - 1];
        valid =
          valid &&
          fieldsComparator(dimTarget, [currentPanel], { fields: [PluginsPanelFields.TITLE] });
      }
    });
  }
  return valid;
};

/**
 * Validate metadata with target
 *
 * @param {ValueTarget} target - target rows
 * @param {MeasureMetadata} measureMetadata - array of rows or columns in metadata
 * @returns {boolean} validation result
 */
const isValidMeasure = (target: Array<ValueTarget>, measureMetadata: Array<MeasureMetadata>) => {
  // validate by indexes || dimension & member || title

  let valid = true;

  if (!measureMetadata || !measureMetadata.length) {
    valid = false;
  } else {
    target.forEach((measureTarget) => {
      if (measureTarget.index) {
        valid =
          valid &&
          fieldsComparator(measureTarget, measureMetadata, { fields: [PluginsPanelFields.INDEX] });
      }

      if (measureTarget.dim) {
        valid =
          valid &&
          fieldsComparator(measureTarget, measureMetadata, {
            fields: [PluginsPanelFields.DIM, PluginsPanelFields.AGG],
          });
      }

      if (measureTarget.title) {
        valid =
          valid &&
          fieldsComparator(measureTarget, measureMetadata, { fields: [PluginsPanelFields.TITLE] });
      }
    });
  }
  return valid;
};

/**
 * Collect and return rows or columns group metadata
 *
 * @param {Target} target - target rows
 * @param {Metadata} metadata - array of rows in metadata
 * @returns {boolean} validation result
 */
// eslint-disable-next-line sonarjs/cognitive-complexity
export const validate = (target: Target, metadata: Metadata) => {
  let valid = true;

  if (target.type && valid) {
    valid = valid && isValidType(target.type, metadata.type);
  }

  if (target.rows && target.rows.length && valid) {
    const rows = metadata.rows ? metadata.rows : [];
    valid = valid && isValidDimension(target.rows, rows);
  }

  if (target.columns && valid) {
    const columns = metadata.columns ? metadata.columns : [];
    valid = valid && isValidDimension(target.columns, columns);
  }

  if (target.values && valid) {
    const measure = metadata.measure ? [metadata.measure] : [];
    valid = valid && isValidMeasure(target.values, measure);
  }

  return valid;
};

export default {
  validate,
};
