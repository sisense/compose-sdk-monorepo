import type {
  BaseMeasure,
  DateDimension,
  Dimension,
  Element,
  MeasureTemplate,
} from '@sisense/sdk-data';
import { DimensionalDataModel, MetadataTypes } from '@sisense/sdk-data';
import { createWriteStream } from 'fs';
import path from 'path';

import { compileTsCode } from './utils/compile-ts-code.js';
import { createInMemoryDuplexStream } from './utils/create-in-memory-duplex-stream.js';
import { formatCode } from './utils/format-code.js';
import type { ElementWriter } from './writers/base.js';
import { NEWLINE } from './writers/base.js';
import { DataSourceWriter } from './writers/datasource.js';
import { DateDimensionWriter, DimensionWriter } from './writers/dimensions.js';
import { ImportsWriter } from './writers/imports.js';
import type { Writer } from './writers/interfaces.js';
import { BaseMeasureWriter, MeasureTemplateWriter } from './writers/measures.js';

function getMetadataWriter(item: Element): ElementWriter<Element> {
  if (MetadataTypes.isDateDimension(item.type)) {
    return new DateDimensionWriter(item as DateDimension, false);
  } else if (MetadataTypes.isDimension(item.type)) {
    return new DimensionWriter(item as Dimension, false);
  } else if (MetadataTypes.isMeasureTemplate(item)) {
    return new MeasureTemplateWriter(item as MeasureTemplate, false);
  } else if (MetadataTypes.isCalculatedMeasure(item)) {
    throw 'not implemented'; //return new SCalculatedMeasure(<CalculatedMeasure>item);
  } else if (MetadataTypes.isBaseMeasure(item)) {
    return new BaseMeasureWriter(item as BaseMeasure, false);
  }

  throw 'unsupported metadata type';
}

type WriteConfig = {
  filename: string;
  dir?: string;
  datamodule?: string;
};

function fillStreamWithTsCode(stream: NodeJS.WritableStream, json: unknown, config: WriteConfig) {
  // generating a dimensional data model from the input json
  const dm = DimensionalDataModel.fromConfig(json);

  const writers: Writer[] = [];
  writers.push(new ImportsWriter(dm.dataSource, config.datamodule));
  writers.push(new DataSourceWriter(dm.dataSource));
  for (const metadataItem of dm.metadata) {
    writers.push(getMetadataWriter(metadataItem));
  }

  for (const writer of writers) {
    stream.write(NEWLINE);
    writer.write(stream, 0);
    stream.write(NEWLINE);
  }
  return stream;
}

/**
 * Generates a TypeScript data-model module from a data model config and writes it, formatted,
 * to `<dir>/<filename>.ts`.
 *
 * @param json - Data model config accepted by `DimensionalDataModel.fromConfig`.
 * @param config - Output file name (without extension), optional output directory, and optional
 *   module to import the data-model helpers from (defaults to `@sisense/sdk-data`).
 * @returns A promise that resolves once the file has been fully written. It rejects when
 *   `config.filename` is empty or the model contains an unsupported metadata type.
 */
export async function writeTypescript(json: unknown, config: WriteConfig) {
  if (!config.filename) {
    throw new Error('filename must be specified');
  }
  const filePath = path.join(config.dir || '', `${config.filename}.ts`);
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- path is the generator's output file chosen by the CLI user
  const fileStream = createWriteStream(filePath, { encoding: 'utf-8' });
  const tsCodeStream = createInMemoryDuplexStream();
  fillStreamWithTsCode(tsCodeStream, json, config);
  tsCodeStream.end();
  const unformattedTsCode = tsCodeStream.getStringData();
  const tsCode = await formatCode(unformattedTsCode, 'ts');
  fileStream.write(tsCode);
  fileStream.end();

  return new Promise<void>((resolve) => {
    fileStream.on('finish', () => {
      resolve();
    });
  });
}

/**
 * Generates a data-model module from a data model config, compiles it, and writes the formatted
 * JavaScript to `<dir>/<filename>.js` and its declarations to `<dir>/<filename>.d.ts`.
 *
 * @param json - Data model config accepted by `DimensionalDataModel.fromConfig`.
 * @param config - Output file name (without extension), optional output directory, and optional
 *   module to import the data-model helpers from (defaults to `@sisense/sdk-data`).
 * @returns A promise that resolves once both files have been fully written. It rejects when
 *   `config.filename` is empty or the model contains an unsupported metadata type.
 */
export async function writeJavascript(json: unknown, config: WriteConfig) {
  if (!config.filename) {
    throw new Error('filename must be specified');
  }
  const tsCodeStream = createInMemoryDuplexStream();
  const jsFilePath = path.join(config.dir || '', `${config.filename}.js`);
  const dtsFilePath = path.join(config.dir || '', `${config.filename}.d.ts`);
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- path is the generator's output file chosen by the CLI user
  const jsFileStream = createWriteStream(jsFilePath, { encoding: 'utf-8' });
  // eslint-disable-next-line security/detect-non-literal-fs-filename -- path is the generator's output file chosen by the CLI user
  const dtsFileStream = createWriteStream(dtsFilePath, { encoding: 'utf-8' });
  fillStreamWithTsCode(tsCodeStream, json, config);
  tsCodeStream.end();
  const tsCode = tsCodeStream.getStringData();
  const { jsCode: unformattedJsCode, typeDefs: unformattedTypeDefs } = compileTsCode(tsCode);
  const [jsCode, typeDefs] = await Promise.all([
    formatCode(unformattedJsCode, 'js'),
    formatCode(unformattedTypeDefs, 'ts'),
  ]);
  jsFileStream.write(jsCode);
  dtsFileStream.write(typeDefs);

  jsFileStream.end();
  dtsFileStream.end();

  return Promise.all([
    new Promise<void>((resolve) => {
      jsFileStream.on('finish', () => {
        resolve();
      });
    }),
    new Promise<void>((resolve) => {
      dtsFileStream.on('finish', () => {
        resolve();
      });
    }),
  ]);
}
