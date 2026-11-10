import { describe, expect, it } from 'vitest';

import {
  describeBlastRadius,
  describeReferences,
  isDeletable,
  normalizeUsage,
} from './formula-usage';

const fusionShape = {
  usedByDashboards: [{ dashboardTitle: 'Q3 revenue review', oid: 'd1' }],
  usedByWidgets: [
    { title: 'Revenue by brand', dashboardTitle: 'Q3 revenue review', dashboardOid: 'd1' },
    { title: 'AOV trend', dashboardTitle: 'Q3 revenue review', dashboardOid: 'd1' },
  ],
  usedByFormulas: ['Gross margin %'],
  usedByAlerts: [],
};

/** Verbatim response from a real instance (GET /api/v1/formulas/usage?oids=…). */
const realResponse = [
  {
    formulaId: '4da3461c-de70-48d6-aa03-500b1711ed69',
    usedByFormulas: [],
    usedByWidgets: [
      {
        title: 'Category Distribution Overview',
        oid: '6a9d866cdfbacb7a826ddc17',
        dashboardid: '6a9d8604dfbacb7a826ddbf9',
        dashboardTitle: 'Sample - Ecommerce',
      },
    ],
    usedByDashboards: [
      { dashboardid: '6a9d8604dfbacb7a826ddbf9', dashboardTitle: 'Sample - Ecommerce' },
    ],
    usedByAlerts: [],
  },
];

describe('normalizeUsage — real instance response', () => {
  const oid = '4da3461c-de70-48d6-aa03-500b1711ed69';

  it('reads the array-of-records shape the API actually returns', () => {
    const usage = normalizeUsage(realResponse, oid);

    expect(usage.unknown).toBe(false);
    expect(usage.total).toBe(2);
    expect(usage.groups.map((g) => g.key)).toEqual(['dashboards', 'widgets']);
  });

  it("links a widget to its DASHBOARD's id, not the widget's own oid", () => {
    const widgets = normalizeUsage(realResponse, oid).groups.find((g) => g.key === 'widgets');

    expect(widgets?.items[0]).toEqual({
      name: 'Category Distribution Overview',
      where: 'Sample - Ecommerce',
      dashboardOid: '6a9d8604dfbacb7a826ddbf9',
    });
  });

  it('picks this formula out of a multi-formula response by formulaId', () => {
    const other = { ...realResponse[0], formulaId: 'other', usedByWidgets: [] };
    const usage = normalizeUsage([other, realResponse[0]], oid);

    expect(usage.total).toBe(2);
  });

  it('blocks deletion and describes the references', () => {
    const usage = normalizeUsage(realResponse, oid);

    expect(isDeletable(usage)).toBe(false);
    expect(describeReferences(usage)).toBe('It is referenced in 1 dashboard and 1 widget.');
  });

  it('falls back to the only entry when the response is untagged', () => {
    const untagged = [{ usedByWidgets: [{ title: 'W' }] }];

    expect(normalizeUsage(untagged, oid).total).toBe(1);
  });

  it('reports a known key that holds no list as unknown, never as unused', () => {
    expect(normalizeUsage([{ usedByWidgets: null }], oid).unknown).toBe(true);
  });

  it("never takes another formula's only entry as this one's", () => {
    const other = [{ formulaId: 'other', usedByWidgets: [] }];

    expect(normalizeUsage(other, oid).unknown).toBe(true);
  });
});

describe('normalizeUsage', () => {
  it('groups the Fusion usedBy* shape and counts every reference', () => {
    const usage = normalizeUsage(fusionShape);

    expect(usage.unknown).toBe(false);
    expect(usage.total).toBe(4);
    expect(usage.groups.map((g) => g.key)).toEqual(['dashboards', 'widgets', 'formulas']);
  });

  it('keeps the host dashboard for items with no address of their own', () => {
    const widgets = normalizeUsage(fusionShape).groups.find((g) => g.key === 'widgets');

    expect(widgets?.items[0]).toEqual({
      name: 'Revenue by brand',
      where: 'Q3 revenue review',
      dashboardOid: 'd1',
    });
  });

  it('accepts bare strings as names', () => {
    const formulas = normalizeUsage(fusionShape).groups.find((g) => g.key === 'formulas');

    expect(formulas?.items).toEqual([{ name: 'Gross margin %' }]);
  });

  it('unwraps a response keyed by formula id', () => {
    const usage = normalizeUsage({ abc: fusionShape }, 'abc');

    expect(usage.total).toBe(4);
  });

  it('reports a recognized-but-empty response as known and unused', () => {
    const usage = normalizeUsage({ usedByDashboards: [], usedByWidgets: [] });

    expect(usage).toMatchObject({ total: 0, unknown: false });
    expect(isDeletable(usage)).toBe(true);
  });

  it('reports an unrecognized or failed response as UNKNOWN, never as unused', () => {
    for (const raw of [null, undefined, 'nope', 42, { somethingElse: true }]) {
      const usage = normalizeUsage(raw);
      expect(usage.unknown).toBe(true);
      // The safety property: unknown usage must never allow a delete.
      expect(isDeletable(usage)).toBe(false);
    }
  });

  it('skips entries with no usable name rather than rendering blanks', () => {
    const usage = normalizeUsage({ usedByWidgets: [{ nothing: 1 }, '', { title: 'Real' }] });

    expect(usage.groups[0].items).toEqual([{ name: 'Real' }]);
    expect(usage.total).toBe(1);
  });
});

describe('describeReferences', () => {
  it('lists the groups largest-first, in prose', () => {
    expect(describeReferences(normalizeUsage(fusionShape))).toBe(
      'It is referenced in 2 widgets, 1 dashboard and 1 other shared formula.',
    );
  });

  it('is empty when nothing references the formula', () => {
    expect(describeReferences(normalizeUsage({ usedByWidgets: [] }))).toBe('');
  });
});

describe('describeBlastRadius', () => {
  it('states the total and the breakdown before an update is applied', () => {
    expect(describeBlastRadius(normalizeUsage(fusionShape))).toBe(
      'This formula is used in 4 places — 2 widgets, 1 dashboard and 1 other shared formula. They all pick up the new definition.',
    );
  });

  it('says nothing when the formula is unused or the usage is unknown', () => {
    expect(describeBlastRadius(normalizeUsage({ usedByWidgets: [] }))).toBe('');
    expect(describeBlastRadius(normalizeUsage(null))).toBe('');
  });
});
