import type { DataSource } from '@sisense/sdk-data';
import { isDataSourceInfo } from '@sisense/sdk-data';

import { NEWLINE } from './base.js';
import type { Writer } from './interfaces.js';

/**
 * Writes the import statements at the top of the generated data model: the type imports (adding
 * `DataSourceInfo` when the data source is an object) and the `create*` factory imports.
 */
export class ImportsWriter implements Writer {
  private dataSource: DataSource;

  private dataModule: string;

  constructor(dataSource: DataSource, dataModule = '@sisense/sdk-data') {
    this.dataSource = dataSource;
    this.dataModule = dataModule;
  }

  write(stream: NodeJS.WritableStream) {
    const typesToImport = ['Dimension', 'DateDimension', 'Attribute'];
    if (isDataSourceInfo(this.dataSource)) {
      typesToImport.push('DataSourceInfo');
    }
    stream.write(
      `import type { ${typesToImport.join(', ')} } from '${this.dataModule}';${NEWLINE}${NEWLINE}`,
    );
    stream.write(
      `import { createAttribute, createDateDimension, createDimension } from '${this.dataModule}';${NEWLINE}${NEWLINE}`,
    );
  }
}
