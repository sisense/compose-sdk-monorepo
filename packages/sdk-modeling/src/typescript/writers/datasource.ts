import type { DataSource, DataSourceInfo } from '@sisense/sdk-data';

import { NEWLINE } from './base.js';
import type { Writer } from './interfaces.js';

/**
 * Writes the `DataSource` export of the generated data model: the data source title as a string,
 * or the full `DataSourceInfo` object when the data source carries a type.
 */
export class DataSourceWriter implements Writer {
  constructor(private dataSource: DataSource) {}

  write(stream: NodeJS.WritableStream) {
    if (isDataSourceInfo(this.dataSource)) {
      stream.write(
        `export const DataSource: DataSourceInfo = ${JSON.stringify(this.dataSource)};${NEWLINE}`,
      );
    } else {
      stream.write(`export const DataSource = '${this.dataSource}';${NEWLINE}`);
    }
  }
}

/**
 * Function to check if the provided data source is a data source info object.
 *
 * @param dataSource - Data source of the data model.
 * @returns `true` when the data source is an object with both `type` and `title`.
 */
function isDataSourceInfo(dataSource: DataSource): dataSource is DataSourceInfo {
  return typeof dataSource === 'object' && 'type' in dataSource && 'title' in dataSource;
}
