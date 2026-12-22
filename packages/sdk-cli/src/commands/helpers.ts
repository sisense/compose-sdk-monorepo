import { levenshtein } from '@sisense/sdk-common';
import type { DataModel, DataSourceField, DataSourceMetadata } from '@sisense/sdk-data';
import { MetadataTypes, parseExpression } from '@sisense/sdk-data';
import { writeJavascript, writeTypescript } from '@sisense/sdk-modeling';
import type { QueryClient } from '@sisense/sdk-query-client';
import { DimensionalQueryClient } from '@sisense/sdk-query-client';
import {
  getAuthenticator,
  HttpClient,
  isBearerAuthenticator,
  isWatAuthenticator,
} from '@sisense/sdk-rest-client';
import { trackCliError } from '@sisense/sdk-tracking';
import path from 'path';

import { PKG_VERSION } from '../package-version.js';
import type { DataSourceSchemaDataset } from '../types.js';

type HttpClientConfig = {
  url: string;
  username?: string;
  password?: string;
  token?: string;
  wat?: string;
};

type SystemSettings = {
  tracking?: {
    apiTelemetry?: boolean;
  };
};

/**
 * Logs in with the given HTTP client and reports the progress to the console.
 *
 * @param httpClient - The HTTP client to log in with.
 * @returns A promise that resolves once the login attempt finishes. Rejected credentials are only
 *   logged as a failure and still resolve; the promise rejects only when the request itself fails.
 */
export const handleHttpClientLogin = async (httpClient: HttpClient) => {
  console.log('Logging in... ');

  try {
    const isLoggedIn = await httpClient.login();
    if (!isLoggedIn) {
      console.log(
        `Failed. ${
          isWatAuthenticator(httpClient.auth) || isBearerAuthenticator(httpClient.auth)
            ? 'Double-check your token'
            : 'Wrong credentials'
        }.\r\n`,
      );
    }
    console.log('OK!\r\n');
  } catch (err) {
    console.log(`Error connecting to ${httpClient.url}. \r\n${err}\r\n`);
    throw err;
  }
};

/**
 * Creates an HTTP client for a Sisense instance and logs in with it.
 *
 * When the instance has API telemetry enabled in its system settings, the client is recreated with
 * the `sdk-cli` origin headers and logged in again.
 *
 * @param config - The instance URL plus one set of credentials: username and password, an API
 *   token, or a web access token (WAT).
 * @returns A promise of the logged-in HTTP client. It rejects when no authentication method can be
 *   derived from the credentials, or when the login request fails.
 */
async function getHttpClient(config: HttpClientConfig) {
  const { url, username, password, token, wat } = config;
  const auth = getAuthenticator({ url, username, password, token, wat });
  if (!auth) {
    throw new Error('Invalid authentication method');
  }
  const env = 'sdk-cli' + (PKG_VERSION ? `-${PKG_VERSION}` : '');
  let httpClient: HttpClient = new HttpClient(url, auth, env);
  await handleHttpClientLogin(httpClient);

  const systemSettings = await httpClient.get<SystemSettings>('api/v1/settings/system');
  if (systemSettings?.tracking?.apiTelemetry) {
    httpClient = new HttpClient(url, auth, env, {
      'x-sisense-origin': 'sdk-cli',
      'x-sisense-sdk': 'csdk-sdk-cli',
    });
    await handleHttpClientLogin(httpClient);
  }

  return httpClient;
}

async function retrieveDataSource(
  queryClient: QueryClient,
  dataSourceTitle: string,
): Promise<DataSourceMetadata> {
  console.log('Getting data source... ');
  const dataSourceList = await queryClient.getDataSourceList();

  let minDistance = Number.MAX_SAFE_INTEGER;
  let minDistanceDataSource: DataSourceMetadata = {
    title: dataSourceTitle,
    live: false,
    fullname: '',
  };

  dataSourceList.forEach((dataSource) => {
    const title = dataSource.title;
    const fullName = dataSource.fullname;

    if (title === dataSourceTitle || dataSourceTitle === fullName) {
      minDistanceDataSource = dataSource;
      minDistance = 0;
    } else {
      // get the most matching data source by comparing levenshtein distance on the title
      const distance = levenshtein(dataSourceTitle, title);
      if (distance < minDistance) {
        minDistance = distance;
        minDistanceDataSource = dataSource;
      }
    }
  });

  if (minDistance === 0) {
    console.log('OK!\r\n');
    return minDistanceDataSource;
  }

  throw new Error(
    `Data source '${dataSourceTitle}' not found. ${
      minDistance <= 3 ? `Did you mean '${minDistanceDataSource.title}'?` : ''
    }`,
  );
}

async function retrieveDataFields(
  queryClient: QueryClient,
  dataSource: DataSourceMetadata,
): Promise<DataSourceField[]> {
  console.log('Getting fields... ');

  // Pass fullname so fields/search can skip a redundant list lookup (Fusion path uses fullname).
  const fields = await queryClient.getDataSourceFields({
    title: dataSource.title,
    type: dataSource.live ? 'live' : 'elasticube',
    fullname: dataSource.fullname,
  });

  try {
    // Schema lookup is by title, not fullname.
    const dataSourceSchema = await queryClient.getDataSourceSchema(dataSource.title);
    return dataSourceSchema?.datasets
      ? addDescriptionToFields(fields, dataSourceSchema.datasets as DataSourceSchemaDataset[])
      : fields;
  } catch (error) {
    if ((error as { status: string }).status === '404' && fields.length) {
      return fields;
    }
    if ((error as { status: string }).status === '403') {
      // the caller may not have permission to access this data source
      console.log(
        `Note: Field descriptions are omitted from the data model due to restricted role of your account`,
      );
    } else {
      throw error;
    }
  } finally {
    console.log('OK!\r\n');
  }

  return fields;
}

function combineDataSourceAndDataFields(
  dataSource: DataSourceMetadata,
  dataFields: DataSourceField[],
) {
  return {
    name: dataSource.title,
    dataSource: {
      title: dataSource.title,
      type: dataSource.live ? 'live' : 'elasticube',
    },
    // include Jaql data source in each of the data fields
    metadata: dataFields.map((field) => ({
      ...field,
      dataSource: { title: dataSource.title, live: dataSource.live },
    })),
  };
}

/**
 * Create a data model for a Sisense data source.
 *
 * @param httpClient - The logged-in HTTP client used to query the instance.
 * @param dataSourceTitle - The title or full name of the data source; it must match exactly.
 * @returns A promise of the data model: one dimension per table, holding its attributes and date
 *   dimensions. On any failure the cause is logged and reported to tracking, and the promise rejects
 *   with no reason.
 */
async function createDataModel(
  httpClient: HttpClient,
  dataSourceTitle: string,
): Promise<DataModel> {
  const queryClient = new DimensionalQueryClient(httpClient);

  try {
    const dataSource = await retrieveDataSource(queryClient, dataSourceTitle);

    const dataFields = await retrieveDataFields(queryClient, dataSource);

    const rawDataModel = combineDataSourceAndDataFields(dataSource, dataFields);

    return rewriteDataModel(rawDataModel);
  } catch (err) {
    trackCliError(
      {
        packageVersion: PKG_VERSION,
        component: 'createDataModel',
        error: err as Error | string,
      },
      httpClient,
    ).catch(() => {});
    console.log(`Error fetching metadata. Reason: ${err}\r\n`);
    return Promise.reject();
  }
}

/**
 * A raw data source field, as `rewriteDataModel` reads it.
 */
type RawDataField = {
  id: string;
  column?: string;
  title?: string;
  table: string;
  dimtype?: string;
  dimensionTable?: boolean;
  description?: string | null;
  dataSource?: unknown;
};

/**
 * The raw data model `rewriteDataModel` is given: a name, the data source, and its fields.
 */
type RawDataModel = {
  name: string;
  dataSource: DataModel['dataSource'];
  metadata: RawDataField[];
};

/**
 * A cleaned field, still tagged with the table it is grouped under.
 */
type GroupedModelField = {
  name: string;
  expression: string;
  type: string;
  group: string;
  description?: string | null;
  dataSource?: unknown;
  title?: string;
};

/**
 * A cleaned field once grouped: an attribute or a date dimension of its table.
 */
type ModelField = Omit<GroupedModelField, 'group'>;

/**
 * One table of the rewritten data model, holding its attributes and date dimensions.
 */
type ModelDimension = {
  name: string;
  type: string;
  dimensions: ModelField[];
  attributes: ModelField[];
};

/**
 * Turns the raw data source fields into the data model shape that the code writers expect.
 *
 * Fields of dimension tables are dropped. Every other field becomes a text, numeric or date
 * attribute, and the fields are grouped by table into dimensions. Mutates the given object.
 *
 * @param dataModel - The raw data model: a name, the data source, and its fields as `metadata`.
 * @returns The same object, with `metadata` replaced by the per-table dimensions.
 */
function rewriteDataModel(dataModel: unknown): DataModel {
  const rawDataModel = dataModel as RawDataModel;
  console.log(`Cleaning metadata... `);
  const fields = rawDataModel.metadata
    .filter((item) => !item.dimensionTable)
    .map((item) => {
      const identityName = item.column ?? parseExpression(item.id).column;
      const title = item.title !== identityName ? item.title : undefined;

      const result: GroupedModelField = {
        name: identityName,
        expression: item.id,
        type: MetadataTypes.Dimension,
        group: item.table,
        description: item.description,
        dataSource: item.dataSource,
      };

      if (title) {
        result.title = title;
      }

      switch (item.dimtype) {
        case 'text':
          result.type = MetadataTypes.TextAttribute;
          break;

        case 'numeric':
          result.type = MetadataTypes.NumericAttribute;
          break;

        case 'datetime':
          result.type = MetadataTypes.DateDimension;
          break;
      }

      return result;
    });

  console.log('OK!\r\n');

  console.log(`Grouping metadata... `);
  const grouped = fields.reduce<Record<string, ModelDimension>>((r, { group, ...field }) => {
    if (!r[group]) {
      r[group] = {
        name: group,
        type: MetadataTypes.Dimension,
        dimensions: [],
        attributes: [],
      };
    }

    // If the field is date, model it as a date dimension
    // otherwise, model the field as a dimension attribute.
    if (field.type === MetadataTypes.DateDimension) {
      r[group].dimensions.push(field);
    } else {
      r[group].attributes.push(field);
    }

    return r;
  }, {});

  Object.assign(rawDataModel, { metadata: Object.values(grouped) });

  console.log('OK!\r\n');

  // The writers read the dimensions as plain objects, not as `Element` instances.
  return dataModel as DataModel;
}

/**
 * Writes the data model to a TypeScript or JavaScript module that declares its dimensions and
 * attributes.
 *
 * @param dataModel - The data model to write.
 * @param outputFilePathInfo - The output directory, base name and extension (`.ts` or `.js`).
 * @returns A promise that resolves once the file is written; it rejects with the writer's error.
 */
async function writeFile(dataModel: DataModel, outputFilePathInfo: SupportedOutputFilePathInfo) {
  const { dir, baseName, extension } = outputFilePathInfo;
  try {
    console.log(`Writing '${getFullFilePath(outputFilePathInfo)}'...`);
    if (extension === '.ts') {
      await writeTypescript(dataModel, { filename: baseName, dir });
    } else if (extension === '.js') {
      await writeJavascript(dataModel, { filename: baseName, dir });
      // Currently, we don't allow writing JSON files. Can be uncommented in the future to enable supporting JSON.
      // } else if (extension === '.json') {
      //   writeFileSync(outputFileName, JSON.stringify(dataModel, null, '    '), 'utf-8');
      // }
    }
    console.log(`OK!\r\n`);
  } catch (err) {
    console.log(`Error writing file. Reason: ${err}\r\n`);
    throw err;
  }
}

/**
 * A file path split into its directory, base name (without extension) and extension.
 */
export type FilePathInfo = { dir: string; baseName: string; extension: string };

type FilePathOptions = {
  filePath?: string;
  defaultFileExtension: SupportedOutputFileExtension;
  defaultBaseName: string;
};

/**
 * Gets the directory, base name, and extension of a file path.
 * If the file path is not provided, the default values are used.
 *
 * @param options - The file path to split, if any (`filePath`), the base name to use without one
 *   (`defaultBaseName`), and the extension to use when the path has none (`defaultFileExtension`).
 * @returns The path parts. The directory is `.` when no file path is given. The extension is taken
 *   from the path as is, so it can be one the CLI does not support.
 */
function getFilePathInfo(options: FilePathOptions): FilePathInfo {
  const { filePath, defaultBaseName, defaultFileExtension } = options;
  const dir = filePath ? path.dirname(filePath) : '.';
  const extension = filePath ? getExtension(filePath, defaultFileExtension) : defaultFileExtension;
  const baseName = filePath ? path.basename(filePath, extension) : defaultBaseName;
  return { dir, baseName, extension };
}

function getExtension(filePath: string, defaultFileExtension: string): string {
  const extname = path.extname(filePath);
  if (extname === '') {
    return defaultFileExtension;
  } else {
    return extname;
  }
}

function getFullFilePath(filePathInfo: FilePathInfo) {
  return path.join(filePathInfo.dir, filePathInfo.baseName + filePathInfo.extension);
}

/**
 * The output file extensions the CLI can write a data model to.
 */
export type SupportedOutputFileExtension = '.ts' | '.js';
/**
 * A file path whose extension is one the CLI can write a data model to.
 */
export type SupportedOutputFilePathInfo = FilePathInfo & {
  extension: SupportedOutputFileExtension;
};

/**
 * Checks whether the data model can be written to a file path.
 *
 * @param filePathInfo - The output file path parts.
 * @returns `true` when the extension is `.ts` or `.js`.
 */
function isSupportedOutputFile(
  filePathInfo: FilePathInfo,
): filePathInfo is SupportedOutputFilePathInfo {
  return ['.ts', '.js'].includes(filePathInfo.extension);
}

/**
 * Add 'description' property from datasource schema columns to datasource fields.
 *
 * @param fields - The data source fields.
 * @param datasets - The data source schema datasets that hold the column descriptions.
 * @returns Copies of the fields, each with the description of its table column, or an empty string
 *   when the column has none.
 */
export function addDescriptionToFields(
  fields: DataSourceField[],
  datasets: DataSourceSchemaDataset[],
): DataSourceField[] {
  const schemaDataDescriptionsMap = datasets.reduce<Record<string, Record<string, string | null>>>(
    (map, dataset) => {
      dataset.schema.tables.forEach((table) => {
        map[table.name] = {};
        table.columns.forEach((column) => {
          map[table.name][column.name] = column.description;
        });
      });
      return map;
    },
    {},
  );

  return fields.map((field) => ({
    ...field,
    description: schemaDataDescriptionsMap[field.table]?.[field.column] || '',
  }));
}

export {
  createDataModel,
  getFilePathInfo,
  getHttpClient,
  isSupportedOutputFile,
  rewriteDataModel,
  writeFile,
};
