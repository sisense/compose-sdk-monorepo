import { normalizeUrl } from '@sisense/sdk-common';
import { PivotQueryResultData } from '@sisense/sdk-data';
import { Authenticator } from '@sisense/sdk-rest-client';

import { PivotDataBuilder, SocketBuilder } from './builders/index.js';
import { JaqlRequest } from './data-load/types.js';

export class PivotQueryClient {
  /**
   * Builder to create on demand a web socket to the Sisense instance
   * Required by the pivot table service
   */
  public socketBuilder: SocketBuilder;

  constructor(url: string, auth: Authenticator, mockSocket = false) {
    this.socketBuilder = new SocketBuilder(normalizeUrl(url), auth, mockSocket);
  }

  /**
   * Runs a pivot query and resolves with its first page.
   *
   * @param jaql - pivot JAQL request
   * @param isPaginated - whether the result is paginated
   * @param elementsPerPage - page size of a paginated result
   * @param useCache - whether to reuse the previously loaded data
   * @param signal - aborts the query, cancelling it on the server
   * @returns the first page of the pivot result
   */
  async queryData(
    jaql: JaqlRequest,
    isPaginated: boolean,
    elementsPerPage: number,
    useCache: boolean,
    signal?: AbortSignal,
  ): Promise<PivotQueryResultData> {
    const pivotDataBuilder = new PivotDataBuilder(this.socketBuilder.socket);
    return pivotDataBuilder.loadInitData(jaql, isPaginated, elementsPerPage, useCache, signal);
  }
}
