import type { DataSource, DimensionalCalculatedMeasure, FormulaJaql } from '@sisense/sdk-data';
import { createDimensionalElementFromJaql, getDataSourceName } from '@sisense/sdk-data';

import { type ClientApplication } from '../../infra/app/types';
import { TranslatableError } from '../../infra/translation/translatable-error';

/**
 * Fetch a formula by oid from the default Sisense instance.
 *
 * @param oid - Formula identifier in Sisense instance.
 * @param app - Client application.
 * @returns The formula as a calculated measure, or `null` when the response is empty.
 */
export async function fetchFormulaByOid(
  oid: string,
  app: ClientApplication,
): Promise<DimensionalCalculatedMeasure | null> {
  try {
    const formula = await app.httpClient.get<FormulaJaql>(
      `api/v1/formulas/${oid}?flat=true`,
      undefined,
      { skipTrackingParam: true },
    );
    if (!formula) {
      return null;
    }
    // For formula jaql this function will create DimensionalCalculatedMeasure
    return createDimensionalElementFromJaql(formula) as DimensionalCalculatedMeasure;
  } catch {
    throw new TranslatableError('errors.sharedFormula.failedToFetchByOid', { oid });
  }
}

/**
 * Fetch a shared formula by name and data source from the Sisense instance.
 *
 * @param name - Formula name/title in Sisense instance.
 * @param dataSource - Data source in Sisense instance.
 * @param app - Client application.
 * @returns The first formula of the data source with the given title as a calculated measure, or
 *   `null` when none matches.
 */
export async function fetchFormula(
  name: string,
  dataSource: DataSource,
  app: ClientApplication,
): Promise<DimensionalCalculatedMeasure | null> {
  try {
    const formulas = await app.httpClient.get<FormulaJaql[]>(
      `api/v1/formulas?datasource=${getDataSourceName(dataSource)}&flat=true`,
      undefined,
      { skipTrackingParam: true },
    );
    const formula = formulas?.find((f: FormulaJaql) => f.title === name);
    if (!formula) {
      return null;
    }
    // For formula jaql this function will create DimensionalCalculatedMeasure
    return createDimensionalElementFromJaql(formula) as DimensionalCalculatedMeasure;
  } catch {
    throw new TranslatableError('errors.sharedFormula.failedToFetchByName', {
      name,
      dataSource: dataSource.toString(),
    });
  }
}
