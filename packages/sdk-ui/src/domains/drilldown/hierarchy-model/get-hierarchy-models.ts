import type { DataSource } from '@sisense/sdk-data';
import type { HttpClient } from '@sisense/sdk-rest-client';

import { RestApi } from '@/infra/api/rest-api';

import type { HierarchyDto } from '../../widgets/components/widget-by-id/types';
import type { HierarchyModel } from './hierarchy-model';
import { fromHierarchyDto as hierarchyModelTranslator } from './hierarchy-model-translator';
import type { GetHierarchiesOptions } from './types';

/**
 * Options for retrieving hierarchy models.
 */
export type GetHierarchyModelsOptions = GetHierarchiesOptions;

/**
 * @param http - The HTTP client used to call the hierarchies REST API.
 * @param options - The dimension to retrieve the hierarchies for, plus optional data source,
 *   hierarchy IDs and `alwaysIncluded` filter.
 * @param defaultDataSource - The data source used when `options.dataSource` is not specified.
 * @returns A promise that resolves to the hierarchy models.
 * @internal
 */
export async function getHierarchyModels(
  http: HttpClient,
  options: GetHierarchyModelsOptions,
  defaultDataSource?: DataSource,
): Promise<HierarchyModel[]> {
  const api = new RestApi(http, defaultDataSource);
  const rawHierarchies = await api.getHierarchies(options);
  return rawHierarchies?.map((rawHierarchy: HierarchyDto) =>
    hierarchyModelTranslator(rawHierarchy),
  );
}
