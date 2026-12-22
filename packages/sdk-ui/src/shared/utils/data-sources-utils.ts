import type { DataSource } from '@sisense/sdk-data';
import { type DataSourceInfo, isDataSourceInfo } from '@sisense/sdk-data';

/** A data source given as its id and title. */
export type DataSourceObject = {
  title: string;
  id: string;
};

/**
 * Gets the id of a data source.
 *
 * @param dataSource - Data source, as a title or a data source info object.
 * @returns The data source id, else its title.
 */
export const getDataSourceId = (dataSource: DataSource): string => {
  return isDataSourceInfo(dataSource) ? dataSource.id || dataSource.title : dataSource;
};

/**
 * Gets the title of a data source.
 *
 * @param dataSource - Data source, as a title or a data source info object.
 * @returns The data source title.
 */
export const getDataSourceTitle = (dataSource: DataSource): string => {
  return isDataSourceInfo(dataSource) ? dataSource.title : dataSource;
};

/**
 * Converts a data source to an object with its id and title.
 *
 * @param dataSource - Data source, as a title or a data source info object.
 * @returns The data source id and title.
 */
export const toDataSourceObject = (dataSource: DataSource): DataSourceObject => {
  return {
    id: getDataSourceId(dataSource),
    title: getDataSourceTitle(dataSource),
  };
};

const isNonBlankString = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

/**
 * Resolves the user-visible label of a data source: the first non-blank display name, else `title`.
 * Display only — queries and matching must keep using `title`.
 *
 * @param title - Identity name of the data source.
 * @param displayNames - Candidate display names, in priority order.
 * @returns The label to render.
 */
export const toDataSourceLabel = (
  title: string,
  ...displayNames: ReadonlyArray<string | null | undefined>
): string => displayNames.find(isNonBlankString) ?? title;

/**
 * A data source that can be labelled: its title, or an object with a title, such as
 * {@link DataSourceInfo} or the data source of an attribute.
 */
export type LabelableDataSource = string | Pick<DataSourceInfo, 'title'>;

/**
 * Resolves the user-visible label of a data source: its server-provided display name, looked up
 * by `title`, else `title`.
 *
 * @param dataSource - Data source to label.
 * @param serverDisplayNames - Display names by data source title, as returned by the server.
 * @returns The label to render.
 */
export const getDataSourceLabel = (
  dataSource: LabelableDataSource,
  serverDisplayNames: ReadonlyMap<string, string> = new Map(),
): string => {
  const title = typeof dataSource === 'string' ? dataSource : dataSource.title;
  return toDataSourceLabel(title, serverDisplayNames.get(title));
};
