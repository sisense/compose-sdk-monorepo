import { Injectable } from '@angular/core';
import type { HierarchyModel } from '@sisense/sdk-ui-preact';
import { type GetHierarchyModelsParams as GetHierarchyModelsParamsPreact } from '@sisense/sdk-ui-preact';
import { getHierarchyModels } from '@sisense/sdk-ui-preact/internal';

import { TrackableService } from '../decorators/trackable.decorator';
import { SisenseContextService } from './sisense-context.service';

/**
 * Parameters for retrieving an existing hierarchy models from the Sisense instance.
 *
 * @public
 */
export interface GetHierarchyModelsParams extends Omit<GetHierarchyModelsParamsPreact, 'enabled'> {}

/**
 * Service for working with Sisense Fusion hierarchies.
 *
 * @group Fusion Assets
 * @fusionEmbed
 * @public
 */
@Injectable({
  providedIn: 'root',
})
@TrackableService<HierarchyService>(['getHierarchyModels'])
export class HierarchyService {
  constructor(private sisenseContextService: SisenseContextService) {}

  /**
   * Retrieves existing hierarchy models from the Sisense instance.
   *
   * @param params - Parameters to identify the target hierarchy models.
   * @returns Hierarchy models array.
   */
  async getHierarchyModels(params: GetHierarchyModelsParams): Promise<HierarchyModel[]> {
    const app = await this.sisenseContextService.getApp();
    return getHierarchyModels(app.httpClient, params, app.defaultDataSource);
  }
}
