import { describe, expect, it } from 'vitest';

import { describeReach, describeReferences, normalizeUsage } from './formula-usage';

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

  it('describes the references', () => {
    const usage = normalizeUsage(realResponse, oid);

    expect(describeReferences(usage)).toBe(
      'It is used in 1 dashboard and 1 widget. Each of them will keep a copy of its current definition and will no longer receive updates from this formula.',
    );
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
  });

  it('reports an unrecognized or failed response as UNKNOWN, never as unused', () => {
    for (const raw of [null, undefined, 'nope', 42, { somethingElse: true }]) {
      const usage = normalizeUsage(raw);
      // The safety property: usage that could not be read never reads as unused.
      expect(usage).toMatchObject({ total: 0, unknown: true });
    }
  });

  it('counts an entry with no usable name, so its formula does not look unused', () => {
    const usage = normalizeUsage({
      usedByWidgets: [{ nothing: 1 }, '', { dashboardid: 'd1', dashboardTitle: 'Sales' }],
    });

    // Never a blank row: the widget with no title of its own still names its dashboard.
    expect(usage.groups[0].items).toEqual([
      { name: '' },
      { name: '' },
      { name: 'Sales', dashboardOid: 'd1' },
    ]);
    expect(usage.total).toBe(3);
    expect(normalizeUsage({ usedByWidgets: [{ oid: 'w1' }] }).total).toBe(1);
  });
});

describe('describeReferences', () => {
  it('lists the groups largest-first, in prose', () => {
    expect(describeReferences(normalizeUsage(fusionShape))).toBe(
      'It is used in 2 widgets, 1 dashboard and 1 other shared formula. Each of them will keep a copy of its current definition and will no longer receive updates from this formula.',
    );
  });

  it('is empty when nothing references the formula', () => {
    expect(describeReferences(normalizeUsage({ usedByWidgets: [] }))).toBe('');
  });
});

describe('describeReach', () => {
  it('counts every place an edit reaches', () => {
    expect(describeReach(normalizeUsage(fusionShape))).toBe(
      'Changes apply to all 4 places that use it',
    );
  });

  it('reads one place in the singular', () => {
    expect(describeReach(normalizeUsage({ usedByWidgets: [{ title: 'Revenue by brand' }] }))).toBe(
      'Changes apply to the 1 place that uses it',
    );
  });

  it('reaches everywhere it is used when the usage is unknown', () => {
    expect(describeReach(normalizeUsage(null))).toBe('Changes apply everywhere it is used');
  });

  it('says nothing when nothing uses the formula', () => {
    expect(describeReach(normalizeUsage({ usedByWidgets: [] }))).toBe('');
  });
});
