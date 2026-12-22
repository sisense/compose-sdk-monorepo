import type { DataSource, DataSourceInfo } from '../interfaces.js';
import { TranslatableError } from '../translation/translatable-error.js';
import { secureRandom } from '../utils.js';
import type { DimensionalElement } from './base.js';
import { create } from './factory.js';
import type { DataModel, Element } from './interfaces.js';

/**
 * The fields `DimensionalDataModel.fromConfig` reads from its config. The constructor takes them
 * as they are given, so they are typed as present.
 */
type DataModelConfig = {
  name: string;
  dataSource: DataSourceInfo;
  metadata: readonly unknown[];
};

/**
 * @internal
 */
export class DimensionalDataModel implements DataModel {
  static fromConfig(config: unknown): DimensionalDataModel {
    const modelConfig = config as DataModelConfig;
    if (modelConfig && !modelConfig.name) {
      throw new TranslatableError('errors.dataModel.noName');
    }

    if (modelConfig && !modelConfig.metadata) {
      throw new TranslatableError('errors.dataModel.noMetadata');
    }

    const metadata = new Array<Element>();

    for (let i = 0; i < modelConfig.metadata.length; i++) {
      metadata.push(create(modelConfig.metadata[i]) as DimensionalElement);
    }

    return new DimensionalDataModel(modelConfig.name, modelConfig.dataSource, metadata);
  }

  constructor(name: string, dataSource: DataSourceInfo, metadata: Element[]) {
    this.name = name;
    this.dataSource = dataSource;
    this.metadata = metadata;

    let key;
    for (let i = 0; i < metadata.length; i++) {
      key = metadata[i].name;

      if (this[metadata[i].name]) {
        key = `${key} (${secureRandom()})`;
      }

      this[key] = metadata[i];
    }
  }

  readonly name: string;

  readonly dataSource: DataSource;

  readonly metadata: Element[];

  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- published API type; typing it is a breaking change
  [propName: string]: any;
}
