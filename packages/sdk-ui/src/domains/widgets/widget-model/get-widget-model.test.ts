import type { HttpClient } from '@sisense/sdk-rest-client';

import {
  CLOSED_CASES_FORMULA_OID,
  closedCasesFormula,
  widgetWithSharedFormulaInValueAndFilter,
} from '@/domains/widgets/components/widget-by-id/__mocks__/widget-with-shared-formulas';

import { getWidgetModel } from './get-widget-model';

describe('getWidgetModel', () => {
  const dashboardOid = 'dashboard-1';
  const widget = widgetWithSharedFormulaInValueAndFilter;

  const httpGet = vi.fn((url: string) => {
    if (url.startsWith(`api/v1/dashboards/${dashboardOid}/widgets/${widget.oid}`)) {
      return Promise.resolve(widget);
    }
    if (url === `api/v1/formulas/${CLOSED_CASES_FORMULA_OID}?flat=true`) {
      return Promise.resolve(closedCasesFormula);
    }
    return Promise.reject(new Error(`unexpected request: ${url}`));
  });
  const httpClient = { get: httpGet } as unknown as HttpClient;

  it('resolves shared formulas in values and filters of a single widget', async () => {
    const widgetModel = await getWidgetModel(httpClient, dashboardOid, widget.oid);

    expect(httpGet).toHaveBeenCalledWith(
      `api/v1/formulas/${CLOSED_CASES_FORMULA_OID}?flat=true`,
      {},
      { skipErrorNotification: true },
    );
    expect(JSON.stringify(widgetModel.dataOptions)).not.toContain('formulaRef');
    expect(JSON.stringify(widgetModel.dataOptions)).toContain('[Cases.IsClosed]');
    expect(JSON.stringify(widgetModel.filters)).not.toContain('formulaRef');
    expect(JSON.stringify(widgetModel.filters)).toContain('[Cases.IsClosed]');
  });
});
